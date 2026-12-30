"""Icone na bandeja do Windows, com avisos. So ctypes, sem dependencias."""
import ctypes
import os
import struct
import threading
from ctypes import wintypes as w

DESENHO = ["................", "....y..y..y.....", ".....y..y.......", "....y..y..y.....", "................", ".cccccccccccc...", ".cbbbbbbbbbbccc.",
           ".cwwwwwwwwwwc.c.", ".cwwwwwwwwwwc.c.", ".cwwwwwwwwwwc.c.", ".cwwwwwwwwwwccc.", ".cwwwwwwwwwwc...", "..cwwwwwwwwc....", "..ccccccccccc...", "cccccccccccccc..", "................"]
CORES = {".": (0, 0, 0, 0), "y": (63, 210, 255, 255), "c": (30, 21, 36, 255), "b": (40, 62, 122, 255), "w": (214, 243, 255, 255)}


def icone(caminho, k=2):
    lado = 16 * k
    pix = b"".join(bytes(CORES[l[x // k]]) for y in range(lado - 1, -1, -1) for l in [DESENHO[y // k]] for x in range(lado))
    dib = struct.pack("<IiiHHIIiiII", 40, lado, lado * 2, 1, 32, 0, len(pix), 0, 0, 0, 0) + pix + bytes(lado * ((lado + 31) // 32 * 4))
    with open(caminho, "wb") as f:
        f.write(struct.pack("<HHH", 0, 1, 1) + struct.pack("<BBBBHHII", lado, lado, 0, 0, 1, 32, len(dib), 22) + dib)


PROC = ctypes.WINFUNCTYPE(ctypes.c_ssize_t, w.HWND, w.UINT, w.WPARAM, w.LPARAM) if os.name == "nt" else None


class NID(ctypes.Structure):
    _fields_ = [("cbSize", w.DWORD), ("hWnd", w.HWND), ("uID", w.UINT), ("uFlags", w.UINT), ("uCallbackMessage", w.UINT), ("hIcon", w.HICON),
                ("szTip", w.WCHAR * 128), ("dwState", w.DWORD), ("dwStateMask", w.DWORD), ("szInfo", w.WCHAR * 256), ("uVersion", w.UINT),
                ("szInfoTitle", w.WCHAR * 64), ("dwInfoFlags", w.DWORD), ("guidItem", ctypes.c_byte * 16), ("hBalloonIcon", w.HICON)]


class Bandeja:
    MSG, AVISO, FIM = 0x8001, 0x8002, 0x8003

    def __init__(self, arquivo_icone, abrir, sair):
        self.arquivo, self.abrir, self.sair = arquivo_icone, abrir, sair
        self.pendente, self.hwnd, self.ok = None, None, threading.Event()
        self.fio = threading.Thread(target=self._rodar, daemon=True)
        self.fio.start()
        self.ok.wait(5)

    def avisar(self, titulo, texto):
        self.pendente = (titulo[:63], texto[:255])
        if self.hwnd:
            self.u.PostMessageW(self.hwnd, self.AVISO, 0, 0)

    def fechar(self):
        if self.hwnd:
            self.u.PostMessageW(self.hwnd, self.FIM, 0, 0)
            self.fio.join(2)

    def _rodar(self):
        u = self.u = ctypes.WinDLL("user32", use_last_error=True)
        s = ctypes.WinDLL("shell32")
        k = ctypes.WinDLL("kernel32")
        k.GetModuleHandleW.restype = w.HMODULE
        k.GetModuleHandleW.argtypes = [w.LPCWSTR]
        u.CreateWindowExW.restype = w.HWND
        u.CreateWindowExW.argtypes = [w.DWORD, w.LPCWSTR, w.LPCWSTR, w.DWORD] + [ctypes.c_int] * 4 + [w.HWND, w.HMENU, w.HINSTANCE, w.LPVOID]
        u.DefWindowProcW.restype = ctypes.c_ssize_t
        u.DefWindowProcW.argtypes = [w.HWND, w.UINT, w.WPARAM, w.LPARAM]
        u.PostMessageW.argtypes = [w.HWND, w.UINT, w.WPARAM, w.LPARAM]
        u.LoadImageW.restype = w.HANDLE
        u.LoadImageW.argtypes = [w.HINSTANCE, w.LPCWSTR, w.UINT, ctypes.c_int, ctypes.c_int, w.UINT]
        u.CreatePopupMenu.restype = w.HMENU
        u.AppendMenuW.argtypes = [w.HMENU, w.UINT, ctypes.c_size_t, w.LPCWSTR]
        u.TrackPopupMenu.argtypes = [w.HMENU, w.UINT, ctypes.c_int, ctypes.c_int, ctypes.c_int, w.HWND, w.LPVOID]
        u.SetForegroundWindow.argtypes = [w.HWND]
        u.DestroyMenu.argtypes = [w.HMENU]
        s.Shell_NotifyIconW.argtypes = [w.DWORD, ctypes.POINTER(NID)]

        class WNDCLASS(ctypes.Structure):
            _fields_ = [("style", w.UINT), ("proc", PROC), ("a", ctypes.c_int), ("b", ctypes.c_int), ("inst", w.HINSTANCE), ("icon", w.HICON),
                        ("cursor", w.HANDLE), ("fundo", w.HBRUSH), ("menu", w.LPCWSTR), ("nome", w.LPCWSTR)]
        self.recriar = u.RegisterWindowMessageW("TaskbarCreated")  # o Explorer reiniciou
        inst = k.GetModuleHandleW(None)
        self.proc = PROC(self._mensagem)
        c = WNDCLASS(proc=self.proc, inst=inst, nome="bitcafe%d" % os.getpid())
        u.RegisterClassW(ctypes.byref(c))
        self.hwnd = u.CreateWindowExW(0, c.nome, "bitcafe", 0, 0, 0, 0, 0, None, None, inst, None)
        self.nid = NID(cbSize=ctypes.sizeof(NID), hWnd=self.hwnd, uID=1, uFlags=7, uCallbackMessage=self.MSG, szTip="BitHogwarts",
                       hIcon=u.LoadImageW(None, self.arquivo, 1, 0, 0, 0x10))
        self.notificar = s.Shell_NotifyIconW
        self.criado = bool(self.notificar(0, ctypes.byref(self.nid)))
        self.ok.set()
        m = w.MSG()
        while u.GetMessageW(ctypes.byref(m), None, 0, 0) > 0:
            u.DispatchMessageW(ctypes.byref(m))

    def _mensagem(self, h, msg, wp, lp):
        u = self.u
        if msg == self.MSG:
            if lp in (0x0202, 0x0405):  # clique no icone ou no aviso
                threading.Thread(target=self.abrir, daemon=True).start()
            elif lp == 0x0205:
                menu, p = u.CreatePopupMenu(), w.POINT()
                u.AppendMenuW(menu, 0, 1, "Abrir o BitHogwarts")
                u.AppendMenuW(menu, 0, 2, "Fechar o BitHogwarts")
                u.GetCursorPos(ctypes.byref(p))
                u.SetForegroundWindow(h)
                r = u.TrackPopupMenu(menu, 0x0102, p.x, p.y, 0, h, None)
                u.DestroyMenu(menu)
                if r:
                    threading.Thread(target=self.abrir if r == 1 else self.sair, daemon=True).start()
        elif msg == self.AVISO and self.pendente:
            n = NID.from_buffer_copy(self.nid)
            n.uFlags, (n.szInfoTitle, n.szInfo), n.dwInfoFlags = 0x10, self.pendente, 0x24  # icone proprio, tamanho grande
            n.hBalloonIcon = self.nid.hIcon
            self.avisou = bool(self.notificar(1, ctypes.byref(n)))
        elif msg == self.recriar:
            self.notificar(0, ctypes.byref(self.nid))
        elif msg == self.FIM:
            self.notificar(2, ctypes.byref(self.nid))
            u.PostQuitMessage(0)
        else:
            return u.DefWindowProcW(h, msg, wp, lp)
        return 0
