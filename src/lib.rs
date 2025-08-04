#![deny(clippy::all)]

use napi::{
  bindgen_prelude::*, threadsafe_function::ThreadsafeFunctionCallMode, Result as NapiResult,
};
use napi_derive::napi;
use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tokio::sync::Mutex;
use usbwatch_rs::{
  monitor_with_callback, AsDeviceHandle, DeviceEventType, DeviceHandle, UsbDeviceInfo,
};

/// USB 设备信息结构体，用于传递给 JavaScript
#[napi(object)]
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UsbDevice {
  /// 设备名称
  pub name: String,
  /// 厂商 ID
  pub vendor_id: Option<String>,
  /// 产品 ID
  pub product_id: Option<String>,
  /// 序列号
  pub serial_number: Option<String>,
  /// 设备路径
  pub device_path: Option<String>,
  /// 事件类型：'connected' 或 'disconnected'
  pub event_type: String,
  /// 时间戳
  pub timestamp: f64,
  /// 平台特定的设备句柄信息
  pub platform_info: Option<String>,
}

/// USB 监听器状态
struct UsbMonitorState {
  is_running: bool,
  stop_signal: Arc<AtomicBool>,
}

/// 全局监听器状态
static USB_MONITOR: once_cell::sync::Lazy<Arc<Mutex<UsbMonitorState>>> =
  once_cell::sync::Lazy::new(|| {
    Arc::new(Mutex::new(UsbMonitorState {
      is_running: false,
      stop_signal: Arc::new(AtomicBool::new(false)),
    }))
  });

impl From<UsbDeviceInfo> for UsbDevice {
  fn from(device_info: UsbDeviceInfo) -> Self {
    // 打印 USB 设备原始信息日志
    println!("=== USB 设备原始信息 ===");
    println!("设备名称: {}", device_info.device_name);
    println!("厂商 ID: {}", device_info.vendor_id);
    println!("产品 ID: {}", device_info.product_id);
    println!("序列号: {:?}", device_info.serial_number);
    println!("事件类型: {:?}", device_info.event_type);
    println!("时间戳: {:?}", device_info.timestamp);

    // 打印设备句柄的详细信息
    let device_handle = device_info.as_device_handle();
    println!("设备句柄信息: {:?}", device_handle);

    let event_type = match device_info.event_type {
      DeviceEventType::Connected => "connected".to_string(),
      DeviceEventType::Disconnected => "disconnected".to_string(),
    };

    let platform_info = match device_handle {
      #[cfg(target_os = "linux")]
      DeviceHandle::Linux {
        sysfs_path,
        device_node,
      } => {
        println!("Linux 平台信息:");
        println!("  sysfs_path: {}", sysfs_path);
        println!("  device_node: {:?}", device_node);
        Some(format!(
          "Linux - sysfs: {}, device_node: {:?}",
          sysfs_path, device_node
        ))
      },
      #[cfg(target_os = "windows")]
      DeviceHandle::Windows {
        instance_id,
        interface_path,
      } => {
        println!("Windows 平台信息:");
        println!("  instance_id: {}", instance_id);
        println!("  interface_path: {:?}", interface_path);
        Some(format!(
          "Windows - instance_id: {}, interface_path: {:?}",
          instance_id, interface_path
        ))
      },
      #[cfg(target_os = "macos")]
      DeviceHandle::Macos { device_id } => {
        println!("macOS 平台信息:");
        println!("  device_id: {}", device_id);
        Some(format!("macOS - device_id: {}", device_id))
      },
      _ => {
        println!("未知平台或不支持的设备句柄类型");
        None
      },
    };

    println!("========================\n");

    UsbDevice {
      name: device_info.device_name,
      vendor_id: Some(device_info.vendor_id),
      product_id: Some(device_info.product_id),
      serial_number: device_info.serial_number,
      device_path: None, // UsbDeviceInfo doesn't have device_path field
      event_type,
      timestamp: device_info.timestamp.timestamp() as f64,
      platform_info,
    }
  }
}

/// 检查当前平台是否支持 USB 监听
#[napi]
pub fn is_usb_monitoring_supported() -> bool {
  usbwatch_rs::is_supported()
}

/// 获取平台信息
#[napi]
pub fn get_platform_info() -> String {
  usbwatch_rs::platform_info().to_string()
}

/// 开始 USB 设备监听
///
/// # 参数
/// * `callback` - 当 USB 设备连接或断开时调用的回调函数
///
/// # 返回值
/// 返回 Promise<void>，如果启动成功则 resolve，否则 reject
#[napi]
pub fn start_usb_monitoring(callback: Function<UsbDevice, ()>) -> NapiResult<()> {
  // 创建线程安全的回调函数
  let tsfn = callback.build_threadsafe_function().build()?;

  // 使用 std::thread 而不是 tokio::spawn 来避免运行时问题
  std::thread::spawn(move || {
    // 创建一个新的 Tokio 运行时
    let rt = match tokio::runtime::Runtime::new() {
      Ok(rt) => rt,
      Err(e) => {
        eprintln!("Failed to create Tokio runtime: {:?}", e);
        return;
      }
    };

    rt.block_on(async move {
      let mut state = USB_MONITOR.lock().await;

      if state.is_running {
        eprintln!("USB monitoring is already running");
        return;
      }

      state.is_running = true;
      state.stop_signal.store(false, Ordering::Relaxed);
      let stop_signal = Arc::clone(&state.stop_signal);
      drop(state);

      let result = monitor_with_callback(move |device_info| {
        println!(">>> USB 监听回调触发 <<<");
        println!("原始 UsbDeviceInfo: {:?}", device_info);

        let usb_device = UsbDevice::from(device_info);

        println!("转换后的 UsbDevice:");
        println!("  name: {}", usb_device.name);
        println!("  vendor_id: {:?}", usb_device.vendor_id);
        println!("  product_id: {:?}", usb_device.product_id);
        println!("  serial_number: {:?}", usb_device.serial_number);
        println!("  event_type: {}", usb_device.event_type);
        println!("  timestamp: {}", usb_device.timestamp);
        println!("  platform_info: {:?}", usb_device.platform_info);

        // 调用线程安全的 JavaScript 回调函数
        let status = tsfn.call(usb_device, ThreadsafeFunctionCallMode::NonBlocking);
        if status != napi::Status::Ok {
          eprintln!("Failed to call JavaScript callback: {:?}", status);
        }
      })
      .await;

      if let Err(e) = result {
        eprintln!("USB monitoring error: {:?}", e);
      }

      // 监听结束时重置状态
      let mut state = USB_MONITOR.lock().await;
      state.is_running = false;
      state.stop_signal.store(false, Ordering::Relaxed);
    });
  });

  Ok(())
}

/// 停止 USB 设备监听
#[napi]
pub async fn stop_usb_monitoring() -> NapiResult<()> {
  let mut state = USB_MONITOR.lock().await;

  if !state.is_running {
    return Err(napi::Error::new(
      napi::Status::InvalidArg,
      "USB monitoring is not running".to_string(),
    ));
  }

  state.is_running = false;
  state.stop_signal.store(true, Ordering::Relaxed);

  Ok(())
}

/// 检查 USB 监听是否正在运行
#[napi]
pub async fn is_usb_monitoring_running() -> bool {
  let state = USB_MONITOR.lock().await;
  state.is_running
}

/// 监听 USB 设备一段时间并返回事件列表
///
/// # 参数
/// * `duration_ms` - 监听持续时间（毫秒）
///
/// # 返回值
/// 返回在指定时间内检测到的 USB 设备事件列表
#[napi]
pub async fn monitor_usb_for_duration(duration_ms: u32) -> NapiResult<Vec<UsbDevice>> {
  let duration = std::time::Duration::from_millis(duration_ms as u64);

  println!(">>> 开始定时 USB 监听 <<<");
  println!("监听时长: {} 毫秒", duration_ms);

  match usbwatch_rs::monitor_for_duration(duration).await {
    Ok(device_infos) => {
      println!(">>> 定时监听完成 <<<");
      println!("检测到 {} 个设备事件", device_infos.len());

      for (index, device_info) in device_infos.iter().enumerate() {
        println!("事件 {}: {:?}", index + 1, device_info);
      }

      let usb_devices: Vec<UsbDevice> = device_infos.into_iter().map(UsbDevice::from).collect();
      Ok(usb_devices)
    }
    Err(e) => {
      eprintln!(">>> 定时监听失败 <<<");
      eprintln!("错误信息: {:?}", e);
      Err(napi::Error::new(
        napi::Status::GenericFailure,
        format!("Failed to monitor USB devices: {}", e),
      ))
    }
  }
}
