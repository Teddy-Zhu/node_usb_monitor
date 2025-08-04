const {
  getPlatformInfo,
  isUsbMonitoringSupported,
  isUsbMonitoringRunning,
  startUsbMonitoring,
  stopUsbMonitoring,
  monitorUsbForDuration,
} = require('./index.js')

// 颜色输出工具函数
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
}

function colorLog(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

// 格式化设备信息
function formatDeviceInfo(device) {
  const timestamp = new Date(device.timestamp).toLocaleString()
  const eventColor = device.eventType === 'connected' ? 'green' : 'red'
  const eventSymbol = device.eventType === 'connected' ? '🔌' : '🔌❌'

  console.log(`${colors[eventColor]}${eventSymbol} USB 设备 ${device.eventType.toUpperCase()}${colors.reset}`)
  console.log(`  📱 设备名称: ${device.name}`)
  console.log(`  🏷️  厂商ID: ${device.vendorId || 'N/A'}`)
  console.log(`  🆔 产品ID: ${device.productId || 'N/A'}`)
  console.log(`  📋 序列号: ${device.serialNumber || 'N/A'}`)
  console.log(`  📂 设备路径: ${device.devicePath || 'N/A'}`)
  console.log(`  ⏰ 时间戳: ${timestamp}`)
  if (device.platformInfo) {
    console.log(`  💻 平台信息: ${device.platformInfo}`)
  }
  console.log('')
}

// 主演示函数
async function runDemo() {
  colorLog('cyan', '🚀 USB 监控库演示程序')
  console.log('')

  try {
    // 1. 获取平台信息
    colorLog('blue', '📋 获取平台信息:')
    const platformInfo = getPlatformInfo()
    console.log(`  平台: ${platformInfo}`)
    console.log('')

    // 2. 检查是否支持 USB 监听
    colorLog('blue', '🔍 检查 USB 监听支持:')
    const isSupported = isUsbMonitoringSupported()
    if (isSupported) {
      colorLog('green', '  ✅ 当前平台支持 USB 监听')
    } else {
      colorLog('red', '  ❌ 当前平台不支持 USB 监听')
      return
    }
    console.log('')

    // 3. 检查监听状态
    colorLog('blue', '📊 检查监听状态:')
    const isRunning = await isUsbMonitoringRunning()
    console.log(`  监听状态: ${isRunning ? '运行中' : '未运行'}`)
    console.log('')

    // 演示菜单
    await showMenu()
  } catch (error) {
    colorLog('red', `❌ 错误: ${error.message}`)
  }
}

// 显示菜单
async function showMenu() {
  colorLog('yellow', '📋 请选择演示功能:')
  console.log('  1. 监听指定时间内的 USB 事件')
  console.log('  2. 启动持续 USB 监听')
  console.log('  3. 停止 USB 监听')
  console.log('  4. 退出程序')
  console.log('')

  // 简单的命令行输入处理
  const readline = require('readline')
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  rl.question('请输入选项 (1-4): ', async (answer) => {
    switch (answer.trim()) {
      case '1':
        await demoMonitorForDuration(rl)
        break
      case '2':
        await demoStartMonitoring(rl)
        break
      case '3':
        await demoStopMonitoring(rl)
        break
      case '4':
        colorLog('cyan', '👋 再见!')
        rl.close()
        return
      default:
        colorLog('red', '❌ 无效选项，请重新选择')
        await showMenu()
        break
    }
  })
}

// 演示：监听指定时间内的 USB 事件
async function demoMonitorForDuration(rl) {
  colorLog('yellow', '⏱️  监听指定时间内的 USB 事件')

  rl.question('请输入监听时间（秒，默认10秒）: ', async (input) => {
    const seconds = parseInt(input) || 10
    const durationMs = seconds * 1000

    colorLog('blue', `🔍 开始监听 ${seconds} 秒...`)
    colorLog('cyan', '💡 提示: 请在监听期间插拔 USB 设备')
    console.log('')

    try {
      const result = await monitorUsbForDuration(durationMs)

      if (result.success && result.data) {
        colorLog('green', `✅ 监听完成，检测到 ${result.data.length} 个事件:`)
        console.log('')

        if (result.data.length === 0) {
          colorLog('yellow', '📭 未检测到任何 USB 设备事件')
        } else {
          result.data.forEach((device, index) => {
            console.log(`--- 事件 ${index + 1} ---`)
            formatDeviceInfo(device)
          })
        }
      } else {
        colorLog('red', `❌ 监听失败: ${result.error || '未知错误'}`)
      }
    } catch (error) {
      colorLog('red', `❌ 监听过程中发生错误: ${error.message}`)
    }

    console.log('')
    await showMenu()
  })
}

// 演示：启动持续 USB 监听
async function demoStartMonitoring(rl) {
  colorLog('yellow', '🔄 启动持续 USB 监听')
  colorLog('cyan', '💡 提示: 监听将持续运行，按 Ctrl+C 或选择停止监听来结束')
  console.log('')

  try {
    const result = startUsbMonitoring((device) => {
      console.log('--- 实时 USB 事件 ---')
      formatDeviceInfo(device)
    })

    if (result.success) {
      colorLog('green', '✅ USB 监听已启动')
      colorLog('blue', '🔍 正在监听 USB 设备变化...')
    } else {
      colorLog('red', `❌ 启动监听失败: ${result.error || '未知错误'}`)
    }
  } catch (error) {
    colorLog('red', `❌ 启动监听时发生错误: ${error.message}`)
  }

  console.log('')
  await showMenu()
}

// 演示：停止 USB 监听
async function demoStopMonitoring(rl) {
  colorLog('yellow', '⏹️  停止 USB 监听')

  try {
    const result = await stopUsbMonitoring()

    if (result.success) {
      colorLog('green', '✅ USB 监听已停止')
    } else {
      colorLog('red', `❌ 停止监听失败: ${result.error || '未知错误'}`)
    }
  } catch (error) {
    colorLog('red', `❌ 停止监听时发生错误: ${error.message}`)
  }

  console.log('')
  await showMenu()
}

// 处理程序退出
process.on('SIGINT', async () => {
  console.log('')
  colorLog('yellow', '🛑 正在退出程序...')

  try {
    const isRunning = await isUsbMonitoringRunning()
    if (isRunning) {
      colorLog('blue', '🔄 正在停止 USB 监听...')
      await stopUsbMonitoring()
      colorLog('green', '✅ USB 监听已停止')
    }
  } catch (error) {
    colorLog('red', `❌ 清理过程中发生错误: ${error.message}`)
  }

  colorLog('cyan', '👋 再见!')
  process.exit(0)
})

// 启动演示
if (require.main === module) {
  runDemo().catch((error) => {
    colorLog('red', `❌ 程序运行错误: ${error.message}`)
    process.exit(1)
  })
}

module.exports = {
  runDemo,
  formatDeviceInfo,
  colorLog,
}
