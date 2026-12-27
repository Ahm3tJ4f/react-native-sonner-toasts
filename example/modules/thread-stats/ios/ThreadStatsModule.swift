import Darwin
import ExpoModulesCore

public class ThreadStatsModule: Module {
  private var mainThread: mach_port_t?

  public func definition() -> ModuleDefinition {
    Name("ThreadStats")

    OnCreate {
      DispatchQueue.main.async { [weak self] in
        self?.mainThread = pthread_mach_thread_np(pthread_self())
      }
    }

    Function("sample") { () -> [String: Double] in
      [
        "js": cpuTime(of: pthread_mach_thread_np(pthread_self())),
        "ui": mainThread.map(cpuTime) ?? 0,
        "memory": memoryInMegabytes(),
      ]
    }
  }
}

private func cpuTime(of thread: mach_port_t) -> Double {
  var info = thread_basic_info()
  var count = mach_msg_type_number_t(
    MemoryLayout<thread_basic_info>.size / MemoryLayout<integer_t>.size)

  let result = withUnsafeMutablePointer(to: &info) {
    $0.withMemoryRebound(to: integer_t.self, capacity: Int(count)) {
      thread_info(thread, thread_flavor_t(THREAD_BASIC_INFO), $0, &count)
    }
  }
  guard result == KERN_SUCCESS else { return 0 }

  let seconds = info.user_time.seconds + info.system_time.seconds
  let microseconds = info.user_time.microseconds + info.system_time.microseconds
  return Double(seconds) * 1000 + Double(microseconds) / 1000
}

// The same number that Xcode shows.
private func memoryInMegabytes() -> Double {
  var info = task_vm_info_data_t()
  var count = mach_msg_type_number_t(
    MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<integer_t>.size)

  let result = withUnsafeMutablePointer(to: &info) {
    $0.withMemoryRebound(to: integer_t.self, capacity: Int(count)) {
      task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &count)
    }
  }
  return result == KERN_SUCCESS ? Double(info.phys_footprint) / 1_048_576 : 0
}
