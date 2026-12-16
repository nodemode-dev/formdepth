package ai.nodemode.formdepth

import android.content.ContentResolver
import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.io.OutputStream

object Files {
    private const val NAME_MAX = 120
    private const val SIZE_MAX = 512L shl 20
    private val unsafe = Regex("[^A-Za-z0-9 ._()-]")
    private val known = listOf(".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff")
    private val byType = mapOf(
        "image/png" to ".png",
        "image/jpeg" to ".jpg",
        "image/webp" to ".webp",
        "image/bmp" to ".bmp",
        "image/tiff" to ".tif",
    )

    fun home(context: Context): File = context.filesDir.canonicalFile

    fun data(context: Context): File = File(home(context), "FormDepth").canonicalFile

    fun safeName(given: String, fallback: String): String =
        unsafe.replace(given, "_").trim('.', ' ').take(NAME_MAX).ifEmpty { fallback }

    fun displayName(context: Context, uri: Uri): String? = runCatching {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) cursor.getString(0) else null
        }
    }.getOrNull() ?: uri.lastPathSegment?.substringAfterLast('/')

    private fun copyCapped(input: InputStream, out: OutputStream): Boolean {
        val buffer = ByteArray(64 * 1024)
        var total = 0L
        while (true) {
            val n = input.read(buffer)
            if (n < 0) return true
            total += n
            if (total > SIZE_MAX) return false
            out.write(buffer, 0, n)
        }
    }

    /** A picture handed over by another app, copied into the app's Inbox for the engine to add: content: addresses
     * only, never file:, at most 512 MiB, and only the picture types FormDepth reads. */
    fun bringIn(context: Context, uri: Uri): File? = runCatching {
        if (uri.scheme != ContentResolver.SCHEME_CONTENT) return null
        val given = displayName(context, uri)?.let { safeName(it, "") }.orEmpty()
        val type = context.contentResolver.getType(uri)?.lowercase()
        val ending = known.firstOrNull { given.lowercase().endsWith(it) }
        val name = when {
            ending != null -> given
            byType[type] != null -> given.ifEmpty { "Picture" } + byType[type]
            else -> return null
        }
        val inbox = File(data(context), "Inbox").apply { mkdirs() }
        val stem = name.substringBeforeLast('.')
        val ext = name.substringAfterLast('.')
        var target = File(inbox, name)
        var n = 2
        while (target.exists()) target = File(inbox, "$stem ($n).$ext").also { n++ }
        val kept = try {
            context.contentResolver.openInputStream(uri)?.use { input -> FileOutputStream(target).use { copyCapped(input, it) } } == true
        } catch (e: Exception) {
            false
        }
        if (!kept) {
            target.delete()
            return null
        }
        target
    }.getOrNull()
}
