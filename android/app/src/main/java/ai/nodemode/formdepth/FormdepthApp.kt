package ai.nodemode.formdepth

import android.app.Application

class FormdepthApp : Application() {
    val engine: Engine by lazy { Engine(this) }
}
