const {
  getPlatformInfo,
  isUsbMonitoringSupported,
  isUsbMonitoringRunning,
  startUsbMonitoring,
  stopUsbMonitoring,
  monitorUsbForDuration,
} = require('./index.js')

// 简单的 USB 监控演示
async function simpleDemo() {
  console.log('=== USB 监控库简单演示 ===\n')

  try {
    // 1. 获取平台信息
    console.log('1. 平台信息:', getPlatformInfo())

    // 2. 检查是否支持 USB 监听
    const isSupported = isUsbMonitoringSupported()
    console.log('2. 是否支持 USB 监听:', isSupported)

    if (!isSupported) {
      console.log('❌ 当前平台不支持 USB 监听，演示结束')
      return
    }

    // 3. 检查当前监听状态
    const isRunning = await isUsbMonitoringRunning()
    console.log('3. 当前监听状态:', isRunning ? '运行中' : '未运行')

    console.log('\n--- 开始演示功能 ---\n')

    // 4. 演示：监听 5 秒内的 USB 事件
    console.log('4. 监听 5 秒内的 USB 事件（请在此期间插拔 USB 设备）...')

    const result = await monitorUsbForDuration(5000)

    if (result.success && result.data) {
      console.log(`✅ 检测到 ${result.data.length} 个事件:`)

      result.data.forEach((device, index) => {
        console.log(`\n事件 ${index + 1}:`)
        console.log(`  - 设备名称: ${device.name}`)
        console.log(`  - 事件类型: ${device.eventType}`)
        console.log(`  - 厂商ID: ${device.vendorId || 'N/A'}`)
        console.log(`  - 产品ID: ${device.productId || 'N/A'}`)
        console.log(`  - 时间: ${new Date(device.timestamp).toLocaleString()}`)
      })
    } else {
      console.log('❌ 监听失败:', result.error || '未知错误')
    }

    console.log('\n--- 演示持续监听（10秒后自动停止） ---\n')

    // 5. 演示：启动持续监听
    console.log('5. 启动持续监听...')

    const startResult = startUsbMonitoring((device) => {
      console.log(`\n🔔 实时事件: ${device.eventType} - ${device.name}`)
      console.log(`   时间: ${new Date(device.timestamp).toLocaleString()}`)
      console.log(`   厂商ID: ${device.vendorId || 'N/A'}`)
      console.log(`   产品ID: ${device.productId || 'N/A'}`)
    })

    if (startResult.success) {
      console.log('✅ 持续监听已启动，请插拔 USB 设备测试...')

      // 等待 10 秒后停止监听
      setTimeout(async () => {
        console.log('\n6. 停止监听...')

        const stopResult = await stopUsbMonitoring()
        if (stopResult.success) {
          console.log('✅ 监听已停止')
        } else {
          console.log('❌ 停止监听失败:', stopResult.error || '未知错误')
        }

        console.log('\n=== 演示结束 ===')
      }, 10000)
    } else {
      console.log('❌ 启动持续监听失败:', startResult.error || '未知错误')
    }
  } catch (error) {
    console.error('❌ 演示过程中发生错误:', error.message)
  }
}

// 运行演示
if (require.main === module) {
  simpleDemo()
}

module.exports = { simpleDemo }
