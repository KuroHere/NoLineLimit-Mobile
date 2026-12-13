import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'overlay_bridge.dart';

class ChartScreen extends StatefulWidget {
  const ChartScreen({super.key});

  @override
  State<ChartScreen> createState() => _ChartScreenState();
}

class _ChartScreenState extends State<ChartScreen> {
  static const String _chartUrl = 'https://www.tradingview.com/chart/';
  static const String _chromeMobileUa =
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

  final OverlayStorage _storage = OverlayStorage();
  final OverlayScriptLoader _loader = OverlayScriptLoader();
  final List<String> _logs = [];

  late final WebViewController _controller;
  OverlayStateSnapshot _overlayState = const OverlayStateSnapshot();
  bool _isLoading = true;
  bool _isInjected = false;
  bool _barCollapsed = false;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xFF131722))
      ..addJavaScriptChannel(
        'NoLineLimitSave',
        onMessageReceived: (msg) async {
          await _storage.saveDrawingsAtomic(msg.message);
        },
      )
      ..addJavaScriptChannel(
        'NoLineLimitState',
        onMessageReceived: (msg) {
          if (!mounted) return;
          setState(() {
            _overlayState = OverlayStateSnapshot.fromJson(msg.message);
          });
        },
      )
      ..addJavaScriptChannel(
        'NoLineLimitLog',
        onMessageReceived: (msg) {
          _appendLog(msg.message);
        },
      )
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageStarted: (_) {
            if (!mounted) return;
            setState(() {
              _isLoading = true;
              _isInjected = false;
            });
          },
          onPageFinished: (url) async {
            if (!mounted) return;
            setState(() => _isLoading = false);
            if (url.toLowerCase().contains('tradingview.com')) {
              await _injectIfNeeded();
            }
          },
        ),
      )
      ..loadRequest(Uri.parse(_chartUrl));
    if (Platform.isAndroid) {
      _controller.setUserAgent(_chromeMobileUa);
    }
  }

  void _appendLog(String line) {
    _logs.add(line);
    if (_logs.length > 80) {
      _logs.removeAt(0);
    }
  }

  Future<void> _injectIfNeeded({bool force = false}) async {
    try {
      if (!force) {
        final exists = await _controller.runJavaScriptReturningResult(
          'Boolean(window.__TV_DRAW_PRO__)',
        );
        if (exists == true || exists == 'true') {
          if (mounted) setState(() => _isInjected = true);
          return;
        }
      }
      final seedJson = await _storage.loadSeedJson();
      final script = await _loader.buildBootstrapScript(seedJson);
      await _controller.runJavaScript(script);
      if (mounted) setState(() => _isInjected = true);
      _appendLog('Overlay injected');
    } catch (e) {
      _appendLog('Inject error: $e');
    }
  }

  Future<void> _callOverlay(String jsCall) async {
    try {
      await _controller.runJavaScript(
        'if (window.__TV_DRAW_PRO__) { $jsCall }',
      );
    } catch (e) {
      _appendLog('Action error: $e');
    }
  }

  Future<void> _exportDrawings() async {
    try {
      final raw = await _controller.runJavaScriptReturningResult(
        'window.__TV_DRAW_PRO__ ? window.__TV_DRAW_PRO__.exportDrawings() : "{}"',
      );
      String jsonText = raw.toString();
      if (jsonText.startsWith('"') && jsonText.endsWith('"')) {
        jsonText = jsonDecode(jsonText) as String;
      }
      await Clipboard.setData(ClipboardData(text: jsonText));
      _showToast('Copied drawings JSON to clipboard');
    } catch (e) {
      _showToast('Export failed: $e');
    }
  }

  Future<void> _importDrawings() async {
    final data = await Clipboard.getData(Clipboard.kTextPlain);
    final text = data?.text?.trim() ?? '';
    if (text.isEmpty) {
      _showToast('Clipboard is empty');
      return;
    }
    try {
      final decoded = jsonDecode(text);
      if (decoded is! Map<String, dynamic>) {
        _showToast('Invalid drawings JSON');
        return;
      }
      final escaped = jsonEncode(text);
      await _callOverlay('window.__TV_DRAW_PRO__.importDrawings($escaped);');
      await _storage.saveDrawingsAtomic(text);
      _showToast('Imported drawings from clipboard');
    } catch (_) {
      _showToast('Clipboard does not contain valid JSON');
    }
  }

  void _showToast(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        duration: const Duration(seconds: 2),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  void _openToolSheet() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF1E222D),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
      ),
      builder: (ctx) => _ToolPickerSheet(
        activeToolId: _overlayState.tool,
        favorites: _overlayState.favorites,
        isVi: _overlayState.language == 'vi',
        onSelect: (toolId) {
          Navigator.pop(ctx);
          _callOverlay('window.__TV_DRAW_PRO__.selectTool(${jsonEncode(toolId)});');
        },
        onToggleFavorite: (toolId) {
          _callOverlay('window.__TV_DRAW_PRO__.toggleFavorite(${jsonEncode(toolId)});');
        },
      ),
    );
  }

  void _openMoreSheet() {
    final isVi = _overlayState.language == 'vi';
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: const Color(0xFF1E222D),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
      ),
      builder: (ctx) => SafeArea(
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const SizedBox(height: 8),
              Container(
                width: 36,
                height: 4,
                decoration: BoxDecoration(
                  color: const Color(0xFF434651),
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              const SizedBox(height: 6),
              ListTile(
                leading: Icon(
                  _overlayState.replayActive
                      ? Icons.stop_circle_outlined
                      : Icons.fast_rewind_outlined,
                  color: _overlayState.replayActive
                      ? const Color(0xFF5B9CF6)
                      : null,
                ),
                title: Text(
                  _overlayState.replayActive
                      ? (isVi ? 'Thoát Replay' : 'Exit Bar Replay')
                      : (isVi ? 'Phát lại nến (Replay)' : 'Bar Replay'),
                ),
                onTap: () {
                  Navigator.pop(ctx);
                  _callOverlay('window.__TV_DRAW_PRO__.toggleReplay();');
                },
              ),
              ListTile(
                leading: Icon(
                  _overlayState.drawingsHidden
                      ? Icons.visibility_outlined
                      : Icons.visibility_off_outlined,
                ),
                title: Text(
                  _overlayState.drawingsHidden
                      ? (isVi ? 'Hiện nét vẽ' : 'Show Drawings')
                      : (isVi ? 'Ẩn nét vẽ' : 'Hide Drawings'),
                ),
                onTap: () {
                  Navigator.pop(ctx);
                  _callOverlay('window.__TV_DRAW_PRO__.toggleHideAll();');
                },
              ),
              ListTile(
                leading: Icon(
                  _overlayState.lockAll ? Icons.lock_open : Icons.lock_outline,
                ),
                title: Text(
                  _overlayState.lockAll
                      ? (isVi ? 'Mở khóa tất cả' : 'Unlock All Drawings')
                      : (isVi ? 'Khóa tất cả nét vẽ' : 'Lock All Drawings'),
                ),
                onTap: () {
                  Navigator.pop(ctx);
                  _callOverlay('window.__TV_DRAW_PRO__.toggleLockAll();');
                },
              ),
              ListTile(
                leading: const Icon(Icons.tune),
                title: Text(isVi ? 'Cài đặt Overlay' : 'Overlay Settings'),
                onTap: () {
                  Navigator.pop(ctx);
                  _callOverlay('window.__TV_DRAW_PRO__.openSettings();');
                },
              ),
              ListTile(
                leading: const Icon(Icons.copy_all_outlined),
                title: Text(
                  isVi ? 'Xuất nét vẽ (Copy JSON)' : 'Export Drawings (Copy JSON)',
                ),
                onTap: () {
                  Navigator.pop(ctx);
                  _exportDrawings();
                },
              ),
              ListTile(
                leading: const Icon(Icons.paste_outlined),
                title: Text(
                  isVi ? 'Nhập nét vẽ (Paste JSON)' : 'Import Drawings (Paste JSON)',
                ),
                onTap: () {
                  Navigator.pop(ctx);
                  _importDrawings();
                },
              ),
              ListTile(
                leading: const Icon(Icons.refresh),
                title: Text(
                  isVi ? 'Tải lại biểu đồ & Inject lại' : 'Reload Chart & Re-inject',
                ),
                onTap: () {
                  Navigator.pop(ctx);
                  _controller.reload();
                },
              ),
              const SizedBox(height: 8),
            ],
          ),
        ),
      ),
    );
  }

  OverlayToolItem _findTool(String id) {
    return kMobileTools.firstWhere(
      (t) => t.id == id,
      orElse: () => kMobileTools.first,
    );
  }

  @override
  Widget build(BuildContext context) {
    final activeTool = _findTool(_overlayState.tool);
    final isLandscape =
        MediaQuery.of(context).orientation == Orientation.landscape;
    final isVi = _overlayState.language == 'vi';
    final showContextBar = !_barCollapsed &&
        !_overlayState.nativeTvMode &&
        (_overlayState.isDrafting || _overlayState.selectedId != null);

    return Scaffold(
      backgroundColor: const Color(0xFF131722),
      body: SafeArea(
        child: Stack(
          children: [
            WebViewWidget(controller: _controller),
            if (_isLoading)
              const Positioned(
                top: 0,
                left: 0,
                right: 0,
                child: LinearProgressIndicator(
                  minHeight: 2,
                  color: Color(0xFF2962FF),
                  backgroundColor: Colors.transparent,
                ),
              ),
            if (showContextBar)
              Positioned(
                left: 10,
                right: 10,
                bottom: 10,
                child: Center(
                  child: _overlayState.isDrafting
                      ? _DraftContextPill(
                          toolLabel: activeTool.label,
                          isPathDraft: _overlayState.isPathDraft,
                          isVi: isVi,
                          onFinish: () => _callOverlay(
                            'window.__TV_DRAW_PRO__.finishDraft();',
                          ),
                          onCancel: () => _callOverlay(
                            'window.__TV_DRAW_PRO__.cancelDraft();',
                          ),
                        )
                      : _SelectionContextPill(
                          locked: _overlayState.selectedLocked,
                          isVi: isVi,
                          onSettings: () => _callOverlay(
                            'window.__TV_DRAW_PRO__.openSettings();',
                          ),
                          onClone: () => _callOverlay(
                            'window.__TV_DRAW_PRO__.cloneSelected();',
                          ),
                          onToggleLock: () => _callOverlay(
                            'window.__TV_DRAW_PRO__.toggleSelectedLock();',
                          ),
                          onDelete: () => _callOverlay(
                            'window.__TV_DRAW_PRO__.deleteSelected();',
                          ),
                          onDeselect: () => _callOverlay(
                            'window.__TV_DRAW_PRO__.clearSelection();',
                          ),
                        ),
                ),
              ),
            if (_barCollapsed)
              Positioned(
                right: 12,
                bottom: 12,
                child: _CollapsedDockPill(
                  activeTool: activeTool,
                  nativeTvMode: _overlayState.nativeTvMode,
                  onExpand: () => setState(() => _barCollapsed = false),
                  onCursor: () => _callOverlay(
                    'window.__TV_DRAW_PRO__.selectTool("cursor");',
                  ),
                ),
              ),
          ],
        ),
      ),
      bottomNavigationBar: _barCollapsed
          ? null
          : Container(
              decoration: const BoxDecoration(
                color: Color(0xFF1E222D),
                border: Border(
                  top: BorderSide(color: Color(0xFF2A2E39), width: 1),
                ),
              ),
              child: SafeArea(
                top: false,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (!isLandscape &&
                        !_overlayState.nativeTvMode &&
                        _overlayState.favorites.isNotEmpty)
                      _FavoritesStrip(
                        activeToolId: _overlayState.tool,
                        favorites: _overlayState.favorites,
                        findTool: _findTool,
                        onSelectTool: (id) => _callOverlay(
                          'window.__TV_DRAW_PRO__.selectTool(${jsonEncode(id)});',
                        ),
                        onOpenPicker: _openToolSheet,
                      ),
                    SizedBox(
                      height: 48,
                      child: SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.symmetric(horizontal: 6),
                        child: Row(
                          children: [
                            _BarAction(
                              icon: activeTool.icon,
                              label: activeTool.label,
                              active: !_overlayState.nativeTvMode &&
                                  _overlayState.tool != 'cursor',
                              onTap: _openToolSheet,
                            ),
                            _ModeChip(
                              nativeTvMode: _overlayState.nativeTvMode,
                              onTap: () => _callOverlay(
                                'window.__TV_DRAW_PRO__.toggleMode();',
                              ),
                            ),
                            _BarIconButton(
                              icon: Icons.near_me_outlined,
                              tooltip: 'Cursor',
                              active: _overlayState.tool == 'cursor',
                              onTap: () => _callOverlay(
                                'window.__TV_DRAW_PRO__.selectTool("cursor");',
                              ),
                            ),
                            _BarIconButton(
                              icon: Icons.undo,
                              tooltip: 'Undo',
                              onTap: () => _callOverlay(
                                'window.__TV_DRAW_PRO__.undo();',
                              ),
                            ),
                            _BarIconButton(
                              icon: Icons.redo,
                              tooltip: 'Redo',
                              onTap: () => _callOverlay(
                                'window.__TV_DRAW_PRO__.redo();',
                              ),
                            ),
                            _BarIconButton(
                              icon: Icons.attractions,
                              tooltip: 'Magnet',
                              active: _overlayState.magnet,
                              activeColor: _overlayState.magnetMode == 'strong'
                                  ? const Color(0xFFFF9800)
                                  : const Color(0xFF5B9CF6),
                              onTap: () => _callOverlay(
                                'window.__TV_DRAW_PRO__.toggleMagnet();',
                              ),
                            ),
                            _BarIconButton(
                              icon: Icons.push_pin_outlined,
                              tooltip: 'Stay in Drawing Mode',
                              active: _overlayState.stayInDrawingMode,
                              onTap: () => _callOverlay(
                                'window.__TV_DRAW_PRO__.toggleStay();',
                              ),
                            ),
                            _BarIconButton(
                              icon: _overlayState.drawingsHidden
                                  ? Icons.visibility_off_outlined
                                  : Icons.visibility_outlined,
                              tooltip: 'Hide / Show Drawings',
                              active: _overlayState.drawingsHidden,
                              activeColor: const Color(0xFFF23645),
                              onTap: () => _callOverlay(
                                'window.__TV_DRAW_PRO__.toggleHideAll();',
                              ),
                            ),
                            _BarIconButton(
                              icon: _isInjected ? Icons.more_horiz : Icons.bolt,
                              tooltip: _isInjected ? 'More' : 'Inject Overlay',
                              onTap: _isInjected
                                  ? _openMoreSheet
                                  : () => _injectIfNeeded(force: true),
                            ),
                            _BarIconButton(
                              icon: Icons.keyboard_arrow_down,
                              tooltip: 'Collapse',
                              onTap: () => setState(() => _barCollapsed = true),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
    );
  }
}

class _CollapsedDockPill extends StatelessWidget {
  const _CollapsedDockPill({
    required this.activeTool,
    required this.nativeTvMode,
    required this.onExpand,
    required this.onCursor,
  });

  final OverlayToolItem activeTool;
  final bool nativeTvMode;
  final VoidCallback onExpand;
  final VoidCallback onCursor;

  @override
  Widget build(BuildContext context) {
    final isDrawing = !nativeTvMode && activeTool.id != 'cursor';
    return Material(
      color: const Color(0xE61E222D),
      elevation: 6,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
        side: const BorderSide(color: Color(0xFF2A2E39)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          InkWell(
            borderRadius: BorderRadius.circular(24),
            onTap: onExpand,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    activeTool.icon,
                    size: 18,
                    color: isDrawing
                        ? const Color(0xFF5B9CF6)
                        : const Color(0xFFD1D4DC),
                  ),
                  const SizedBox(width: 6),
                  const Icon(
                    Icons.keyboard_arrow_up,
                    size: 18,
                    color: Color(0xFF9598A1),
                  ),
                ],
              ),
            ),
          ),
          if (isDrawing) ...[
            Container(width: 1, height: 20, color: const Color(0xFF2A2E39)),
            IconButton(
              constraints: const BoxConstraints(minWidth: 40, minHeight: 40),
              padding: EdgeInsets.zero,
              icon: const Icon(Icons.close, size: 18, color: Color(0xFFD1D4DC)),
              tooltip: 'Cursor',
              onPressed: onCursor,
            ),
          ],
        ],
      ),
    );
  }
}

class _SelectionContextPill extends StatelessWidget {
  const _SelectionContextPill({
    required this.locked,
    required this.isVi,
    required this.onSettings,
    required this.onClone,
    required this.onToggleLock,
    required this.onDelete,
    required this.onDeselect,
  });

  final bool locked;
  final bool isVi;
  final VoidCallback onSettings;
  final VoidCallback onClone;
  final VoidCallback onToggleLock;
  final VoidCallback onDelete;
  final VoidCallback onDeselect;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xF01E222D),
      elevation: 8,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: Color(0xFF363A45)),
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            _ContextChipButton(
              icon: Icons.tune,
              label: isVi ? 'Chỉnh sửa' : 'Style',
              onTap: onSettings,
            ),
            _ContextChipButton(
              icon: Icons.copy_outlined,
              label: isVi ? 'Nhân bản' : 'Clone',
              onTap: onClone,
            ),
            _ContextChipButton(
              icon: locked ? Icons.lock : Icons.lock_open,
              label: locked ? (isVi ? 'Đã khóa' : 'Locked') : (isVi ? 'Khóa' : 'Lock'),
              active: locked,
              onTap: onToggleLock,
            ),
            _ContextChipButton(
              icon: Icons.delete_outline,
              label: isVi ? 'Xóa' : 'Delete',
              color: const Color(0xFFF23645),
              onTap: onDelete,
            ),
            IconButton(
              constraints: const BoxConstraints(minWidth: 38, minHeight: 38),
              padding: EdgeInsets.zero,
              icon: const Icon(Icons.close, size: 18, color: Color(0xFF9598A1)),
              onPressed: onDeselect,
            ),
          ],
        ),
      ),
    );
  }
}

class _DraftContextPill extends StatelessWidget {
  const _DraftContextPill({
    required this.toolLabel,
    required this.isPathDraft,
    required this.isVi,
    required this.onFinish,
    required this.onCancel,
  });

  final String toolLabel;
  final bool isPathDraft;
  final bool isVi;
  final VoidCallback onFinish;
  final VoidCallback onCancel;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xF01E222D),
      elevation: 8,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: Color(0xFF2962FF)),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.edit, size: 16, color: Color(0xFF5B9CF6)),
            const SizedBox(width: 8),
            Text(
              toolLabel,
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: Color(0xFFF0F3FA),
              ),
            ),
            if (isPathDraft) ...[
              const SizedBox(width: 10),
              FilledButton.tonal(
                style: FilledButton.styleFrom(
                  minimumSize: const Size(0, 34),
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  backgroundColor: const Color(0xFF2962FF),
                  foregroundColor: Colors.white,
                ),
                onPressed: onFinish,
                child: Text(isVi ? 'Xong' : 'Done'),
              ),
            ],
            const SizedBox(width: 6),
            TextButton(
              style: TextButton.styleFrom(
                minimumSize: const Size(0, 34),
                padding: const EdgeInsets.symmetric(horizontal: 10),
                foregroundColor: const Color(0xFFF23645),
              ),
              onPressed: onCancel,
              child: Text(isVi ? 'Hủy' : 'Cancel'),
            ),
          ],
        ),
      ),
    );
  }
}

class _ContextChipButton extends StatelessWidget {
  const _ContextChipButton({
    required this.icon,
    required this.label,
    required this.onTap,
    this.active = false,
    this.color,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final bool active;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final fg = color ??
        (active ? const Color(0xFF5B9CF6) : const Color(0xFFD1D4DC));
    return InkWell(
      borderRadius: BorderRadius.circular(10),
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 17, color: fg),
            const SizedBox(width: 5),
            Text(
              label,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: fg,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _FavoritesStrip extends StatelessWidget {
  const _FavoritesStrip({
    required this.activeToolId,
    required this.favorites,
    required this.findTool,
    required this.onSelectTool,
    required this.onOpenPicker,
  });

  final String activeToolId;
  final List<String> favorites;
  final OverlayToolItem Function(String id) findTool;
  final ValueChanged<String> onSelectTool;
  final VoidCallback onOpenPicker;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 40,
      decoration: const BoxDecoration(
        border: Border(
          bottom: BorderSide(color: Color(0xFF262A35), width: 1),
        ),
      ),
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        itemCount: favorites.length + 1,
        separatorBuilder: (_, __) => const SizedBox(width: 4),
        itemBuilder: (_, idx) {
          if (idx == favorites.length) {
            return InkWell(
              borderRadius: BorderRadius.circular(8),
              onTap: onOpenPicker,
              child: Container(
                width: 34,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: const Color(0xFF252936),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Icon(
                  Icons.add,
                  size: 18,
                  color: Color(0xFF9598A1),
                ),
              ),
            );
          }
          final tool = findTool(favorites[idx]);
          final selected = tool.id == activeToolId;
          return InkWell(
            borderRadius: BorderRadius.circular(8),
            onTap: () => onSelectTool(tool.id),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: selected
                    ? const Color(0x382962FF)
                    : const Color(0xFF252936),
                borderRadius: BorderRadius.circular(8),
                border: selected
                    ? Border.all(color: const Color(0xFF2962FF))
                    : null,
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    tool.icon,
                    size: 16,
                    color: selected
                        ? const Color(0xFF5B9CF6)
                        : const Color(0xFFD1D4DC),
                  ),
                  const SizedBox(width: 5),
                  Text(
                    tool.label,
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
                      color: selected
                          ? const Color(0xFF5B9CF6)
                          : const Color(0xFFD1D4DC),
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

class _ModeChip extends StatelessWidget {
  const _ModeChip({
    required this.nativeTvMode,
    required this.onTap,
  });

  final bool nativeTvMode;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final fg = nativeTvMode ? const Color(0xFFFF9800) : const Color(0xFF5B9CF6);
    final bg = nativeTvMode
        ? const Color(0x2EFF9800)
        : const Color(0x2E2962FF);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: InkWell(
        borderRadius: BorderRadius.circular(8),
        onTap: onTap,
        child: Container(
          height: 32,
          padding: const EdgeInsets.symmetric(horizontal: 10),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(8),
          ),
          child: Text(
            nativeTvMode ? 'TV' : 'Overlay',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: fg,
            ),
          ),
        ),
      ),
    );
  }
}

class _BarAction extends StatelessWidget {
  const _BarAction({
    required this.icon,
    required this.label,
    required this.active,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = active ? const Color(0xFF5B9CF6) : const Color(0xFFD1D4DC);
    return InkWell(
      borderRadius: BorderRadius.circular(8),
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 19, color: color),
            const SizedBox(width: 5),
            ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 88),
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: active ? FontWeight.w600 : FontWeight.w500,
                  color: color,
                ),
              ),
            ),
            const Icon(Icons.arrow_drop_up, size: 16, color: Color(0xFF9598A1)),
          ],
        ),
      ),
    );
  }
}

class _BarIconButton extends StatelessWidget {
  const _BarIconButton({
    required this.icon,
    required this.tooltip,
    required this.onTap,
    this.active = false,
    this.activeColor = const Color(0xFF5B9CF6),
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback onTap;
  final bool active;
  final Color activeColor;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 44,
      height: 44,
      child: IconButton(
        tooltip: tooltip,
        onPressed: onTap,
        padding: EdgeInsets.zero,
        icon: Icon(
          icon,
          size: 21,
          color: active ? activeColor : const Color(0xFF9598A1),
        ),
      ),
    );
  }
}

class _ToolPickerSheet extends StatefulWidget {
  const _ToolPickerSheet({
    required this.activeToolId,
    required this.favorites,
    required this.isVi,
    required this.onSelect,
    required this.onToggleFavorite,
  });

  final String activeToolId;
  final List<String> favorites;
  final bool isVi;
  final ValueChanged<String> onSelect;
  final ValueChanged<String> onToggleFavorite;

  @override
  State<_ToolPickerSheet> createState() => _ToolPickerSheetState();
}

class _ToolPickerSheetState extends State<_ToolPickerSheet> {
  String _query = '';
  String _category = 'All';
  late Set<String> _favSet;

  static const List<String> _categories = [
    'All',
    'Favorites',
    'Lines',
    'Channels',
    'Fib & Gann',
    'Trading',
    'Shapes',
    'Annotation',
    'Patterns',
  ];

  @override
  void initState() {
    super.initState();
    _favSet = Set<String>.from(widget.favorites);
  }

  @override
  Widget build(BuildContext context) {
    final q = _query.toLowerCase();
    final filtered = kMobileTools.where((t) {
      if (_category == 'Favorites' && !_favSet.contains(t.id)) return false;
      if (_category != 'All' &&
          _category != 'Favorites' &&
          t.category != _category) {
        return false;
      }
      if (q.isEmpty) return true;
      return t.label.toLowerCase().contains(q) ||
          t.category.toLowerCase().contains(q);
    }).toList();

    return DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.72,
      minChildSize: 0.45,
      maxChildSize: 0.92,
      builder: (ctx, scrollCtrl) => Column(
        children: [
          const SizedBox(height: 8),
          Container(
            width: 36,
            height: 4,
            decoration: BoxDecoration(
              color: const Color(0xFF434651),
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
            child: TextField(
              onChanged: (v) => setState(() => _query = v.trim()),
              style: const TextStyle(color: Color(0xFFD1D4DC), fontSize: 15),
              decoration: InputDecoration(
                hintText: widget.isVi
                    ? 'Tìm công cụ vẽ...'
                    : 'Search drawing tools...',
                hintStyle: const TextStyle(color: Color(0xFF787B86)),
                prefixIcon: const Icon(Icons.search, color: Color(0xFF787B86)),
                filled: true,
                fillColor: const Color(0xFF131722),
                contentPadding: const EdgeInsets.symmetric(vertical: 12),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                  borderSide: BorderSide.none,
                ),
              ),
            ),
          ),
          SizedBox(
            height: 40,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              itemCount: _categories.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (_, idx) {
                final cat = _categories[idx];
                final active = _category == cat;
                return ChoiceChip(
                  label: Text(cat),
                  selected: active,
                  onSelected: (_) => setState(() => _category = cat),
                  backgroundColor: const Color(0xFF131722),
                  selectedColor: const Color(0x382962FF),
                  side: BorderSide(
                    color: active
                        ? const Color(0xFF2962FF)
                        : const Color(0xFF2A2E39),
                  ),
                  labelStyle: TextStyle(
                    fontSize: 12,
                    fontWeight: active ? FontWeight.w600 : FontWeight.w500,
                    color: active
                        ? const Color(0xFF5B9CF6)
                        : const Color(0xFFD1D4DC),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 6),
          Expanded(
            child: ListView.builder(
              controller: scrollCtrl,
              itemCount: filtered.length,
              itemBuilder: (_, idx) {
                final item = filtered[idx];
                final isSelected = item.id == widget.activeToolId;
                final isFav = _favSet.contains(item.id);
                return ListTile(
                  minVerticalPadding: 10,
                  leading: Icon(
                    item.icon,
                    color: isSelected
                        ? const Color(0xFF5B9CF6)
                        : const Color(0xFFD1D4DC),
                  ),
                  title: Text(
                    item.label,
                    style: TextStyle(
                      color: isSelected
                          ? const Color(0xFF5B9CF6)
                          : const Color(0xFFD1D4DC),
                      fontWeight:
                          isSelected ? FontWeight.w600 : FontWeight.normal,
                    ),
                  ),
                  subtitle: Text(
                    item.category,
                    style: const TextStyle(
                      color: Color(0xFF787B86),
                      fontSize: 12,
                    ),
                  ),
                  trailing: item.id == 'cursor'
                      ? null
                      : IconButton(
                          icon: Icon(
                            isFav ? Icons.star : Icons.star_border,
                            color: isFav
                                ? const Color(0xFFFFB74D)
                                : const Color(0xFF787B86),
                          ),
                          onPressed: () {
                            setState(() {
                              if (isFav) {
                                _favSet.remove(item.id);
                              } else {
                                _favSet.add(item.id);
                              }
                            });
                            widget.onToggleFavorite(item.id);
                          },
                        ),
                  onTap: () => widget.onSelect(item.id),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
