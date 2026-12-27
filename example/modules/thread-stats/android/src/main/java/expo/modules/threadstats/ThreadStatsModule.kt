package expo.modules.threadstats

import android.os.Debug
import android.os.Process
import android.system.Os
import android.system.OsConstants
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class ThreadStatsModule : Module() {
  private val pageSize = Os.sysconf(OsConstants._SC_PAGESIZE)

  override fun definition() = ModuleDefinition {
    Name("ThreadStats")

    Function("sample") {
      mapOf(
        "js" to Debug.threadCpuTimeNanos() / 1e6,
        // The main thread has the same id as the process.
        "ui" to cpuTime(Process.myPid()),
        "memory" to residentPages() * pageSize / 1_048_576.0,
      )
    }
  }

  // The first number is the CPU time in nanoseconds.
  private fun cpuTime(threadId: Int): Double =
    runCatching {
      File("/proc/self/task/$threadId/schedstat").readText().split(" ")[0].toDouble() / 1e6
    }.getOrDefault(0.0)

  private fun residentPages(): Long =
    runCatching { File("/proc/self/statm").readText().split(" ")[1].toLong() }.getOrDefault(0)
}
