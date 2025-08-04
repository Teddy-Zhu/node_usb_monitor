# Node USB Monitor

> 基于 napi-rs 和 usbwatch-rs 构建的跨平台 USB 设备监听库

一个高性能的 Node.js USB 设备监听库，使用 Rust 编写核心逻辑，通过 napi-rs 提供 JavaScript 接口。支持实时监听 USB 设备的连接和断开事件。

## 特性

- 🚀 **高性能**: 使用 Rust 编写，性能优异
- 🔄 **实时监听**: 实时检测 USB 设备连接和断开事件
- 🌍 **跨平台**: 支持 Linux、Windows、macOS
- 📦 **易于使用**: 简洁的 JavaScript API
- 🔧 **TypeScript 支持**: 完整的类型定义
- ⚡ **异步支持**: 基于 Promise 的异步 API

## 平台支持

| 平台    | 支持状态 | 实现方式                       |
| ------- | -------- | ------------------------------ |
| Linux   | ✅       | sysfs 文件系统                 |
| Windows | ✅       | Win32 Device Installation APIs |
| macOS   | ✅       | IOKit 框架                     |

## 安装

```bash
npm install node_usb_monitor
# 或
yarn add node_usb_monitor
```

## 快速开始

### 基本用法

```javascript
const { isUsbMonitoringSupported, startUsbMonitoring, stopUsbMonitoring } = require('node_usb_monitor')

// 检查平台支持
if (!isUsbMonitoringSupported()) {
  console.log('当前平台不支持 USB 监听')
  process.exit(1)
}

// USB 设备事件回调
function onUsbEvent(device) {
  console.log(`USB 设备 ${device.eventType}:`, device.name)
  console.log('厂商 ID:', device.vendorId)
  console.log('产品 ID:', device.productId)
  console.log('设备路径:', device.devicePath)
}

// 开始监听
async function startMonitoring() {
  try {
    await startUsbMonitoring(onUsbEvent)
    console.log('USB 监听已启动')
  } catch (error) {
    console.error('启动监听失败:', error)
  }
}

startMonitoring()
```

### 短时间监听

```javascript
const { monitorUsbForDuration } = require('node_usb_monitor')

async function monitorForFiveSeconds() {
  try {
    // 监听 5 秒钟
    const events = await monitorUsbForDuration(5000)
    console.log(`检测到 ${events.length} 个 USB 事件:`)
    events.forEach((device) => {
      console.log(`- ${device.name}: ${device.eventType}`)
    })
  } catch (error) {
    console.error('监听失败:', error)
  }
}

monitorForFiveSeconds()
```

## API 文档

### 类型定义

```typescript
interface UsbDevice {
  /** 设备名称 */
  name: string
  /** 厂商 ID (十六进制字符串) */
  vendorId?: string
  /** 产品 ID (十六进制字符串) */
  productId?: string
  /** 序列号 */
  serialNumber?: string
  /** 设备路径 */
  devicePath?: string
  /** 事件类型：'connected' 或 'disconnected' */
  eventType: 'connected' | 'disconnected'
  /** 时间戳 (Unix 时间戳，秒) */
  timestamp: number
  /** 平台特定的设备句柄信息 */
  platformInfo?: string
}

type UsbDeviceCallback = (device: UsbDevice) => void
```

### 函数

#### `isUsbMonitoringSupported(): boolean`

检查当前平台是否支持 USB 监听。

**返回值**: `boolean` - 如果支持返回 `true`，否则返回 `false`

#### `getPlatformInfo(): string`

获取当前平台的 USB 监听实现信息。

**返回值**: `string` - 平台信息描述

#### `startUsbMonitoring(callback: UsbDeviceCallback): Promise<void>`

开始 USB 设备监听。

**参数**:

- `callback`: USB 设备事件回调函数

**返回值**: `Promise<void>` - 启动成功时 resolve

**异常**: 如果监听已在运行或启动失败时抛出错误

#### `stopUsbMonitoring(): Promise<void>`

停止 USB 设备监听。

**返回值**: `Promise<void>` - 停止成功时 resolve

**异常**: 如果监听未运行时抛出错误

#### `isUsbMonitoringRunning(): Promise<boolean>`

检查 USB 监听是否正在运行。

**返回值**: `Promise<boolean>` - 如果正在运行返回 `true`

#### `monitorUsbForDuration(durationMs: number): Promise<UsbDevice[]>`

监听 USB 设备指定时间并返回事件列表。

**参数**:

- `durationMs`: 监听持续时间（毫秒）

**返回值**: `Promise<UsbDevice[]>` - 检测到的 USB 设备事件列表

## 示例

运行示例程序：

```bash
node example.js
```

示例程序将演示：

1. 平台支持检查
2. 短时间监听（5秒）
3. 持续监听（按 Ctrl+C 停止）

## 开发

### 环境要求

- Node.js 14+
- Rust 1.70+
- 支持的操作系统：Linux、Windows、macOS

### 构建

```bash
# 安装依赖
yarn install

# 构建 Rust 代码
yarn build

# 开发模式构建
yarn build:debug
```

### 测试

```bash
yarn test
```

## 许可证

MIT License
