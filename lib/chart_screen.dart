import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'overlay_bridge.dart';
import 'ui/tv_icons.dart';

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

  static const MethodChannel _deepLinkChannel =
      MethodChannel('com.nolinelimit/deeplink');

  late final WebViewController _controller;
  OverlayStateSnapshot _overlayState = const OverlayStateSnapshot();
  bool _isLoading = true;
  bool _isInjected = false;
  bool _barCollapsed = false;
  bool _isDarkTheme = true;
  String? _pendingSyncLink;

  TvPalette get _palette => _isDarkTheme ? TvPalette.dark : TvPalette.light;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(TvPalette.dark.bgBase)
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
    _initDeepLinks();
  }

  Future<void> _initDeepLinks() async {
    _deepLinkChannel.setMethodCallHandler((call) async {
      if (call.method == 'onLink' && call.arguments is String) {
        _handleSyncDeepLink(call.arguments as String);
      }
    });
    try {
      final initial =
          await _deepLinkChannel.invokeMethod<String>('getInitialLink');
      if (initial != null && initial.isNotEmpty) {
        _handleSyncDeepLink(initial);
      }
    } catch (_) {}
  }

  void _handleSyncDeepLink(String link) {
    if (!link.contains('sync')) return;
    if (_isInjected) {
      _callOverlay(
        'window.__TV_DRAW_PRO__.joinSyncRoom(${jsonEncode(link)});',
      );
      _showToast(
        _overlayState.language == 'vi'
            ? 'Đang đồng bộ từ phòng QR...'
            : 'Joining QR sync room...',
      );
    } else {
      _pendingSyncLink = link;
    }
  }

  void _appendLog(String line) {
    _logs.add(line);
    if (_logs.length > 80) {
      _logs.removeAt(0);
    }
  }

  Future<void> _syncWebTheme() async {
    final themeVal = _isDarkTheme ? 'dark' : 'light';
    try {
      await _controller.runJavaScript(
        'document.documentElement.setAttribute("data-tvd-theme", "$themeVal");',
      );
    } catch (_) {}
  }

  void _toggleTheme() {
    HapticFeedback.lightImpact();
    setState(() => _isDarkTheme = !_isDarkTheme);
    final p = _palette;
    SystemChrome.setSystemUIOverlayStyle(
      SystemUiOverlayStyle(
        statusBarColor: Colors.transparent,
        statusBarIconBrightness:
            p.isDark ? Brightness.light : Brightness.dark,
        systemNavigationBarColor: p.bgBase,
        systemNavigationBarIconBrightness:
            p.isDark ? Brightness.light : Brightness.dark,
      ),
    );
    _syncWebTheme();
  }

  Future<void> _injectIfNeeded({bool force = false}) async {
    try {
      if (!force) {
        final exists = await _controller.runJavaScriptReturningResult(
          'Boolean(window.__TV_DRAW_PRO__)',
        );
        if (exists == true || exists == 'true') {
          if (mounted) setState(() => _isInjected = true);
          await _syncWebTheme();
          return;
        }
      }
      final seedJson = await _storage.loadSeedJson();
      final script = await _loader.buildBootstrapScript(seedJson);
      await _controller.runJavaScript(script);
      await _syncWebTheme();
      if (mounted) setState(() => _isInjected = true);
      if (_pendingSyncLink != null) {
        final link = _pendingSyncLink!;
        _pendingSyncLink = null;
        _handleSyncDeepLink(link);
      }
      _appendLog('Overlay injected');
    } catch (e) {
      _appendLog('Inject error: $e');
    }
  }

  Future<void> _callOverlay(String jsCall) async {
    HapticFeedback.selectionClick();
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
      ),
    );
  }

  void _openToolSheet() {
    HapticFeedback.lightImpact();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _ToolPickerSheet(
        palette: _palette,
        activeToolId: _overlayState.tool,
        favorites: _overlayState.favorites,
        drawingCount: _overlayState.count,
        isVi: _overlayState.language == 'vi',
        onSelect: (toolId) {
          Navigator.pop(ctx);
          _callOverlay(
            'window.__TV_DRAW_PRO__.selectTool(${jsonEncode(toolId)});',
          );
        },
        onToggleFavorite: (toolId) {
          _callOverlay(
            'window.__TV_DRAW_PRO__.toggleFavorite(${jsonEncode(toolId)});',
          );
        },
      ),
    );
  }

  void _openMoreSheet() {
    HapticFeedback.lightImpact();
    final isVi = _overlayState.language == 'vi';
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _MoreActionsSheet(
        palette: _palette,
        state: _overlayState,
        isVi: isVi,
        onToggleTheme: () {
          Navigator.pop(ctx);
          _toggleTheme();
        },
        onOpenQrSync: () {
          Navigator.pop(ctx);
          _callOverlay('window.__TV_DRAW_PRO__.openQrModal();');
        },
        onReplay: () {
          Navigator.pop(ctx);
          _callOverlay('window.__TV_DRAW_PRO__.toggleReplay();');
        },
        onToggleHide: () {
          Navigator.pop(ctx);
          _callOverlay('window.__TV_DRAW_PRO__.toggleHideAll();');
        },
        onToggleLock: () {
          Navigator.pop(ctx);
          _callOverlay('window.__TV_DRAW_PRO__.toggleLockAll();');
        },
        onSettings: () {
          Navigator.pop(ctx);
          _callOverlay('window.__TV_DRAW_PRO__.openSettings();');
        },
        onExport: () {
          Navigator.pop(ctx);
          _exportDrawings();
        },
        onImport: () {
          Navigator.pop(ctx);
          _importDrawings();
        },
        onReload: () {
          Navigator.pop(ctx);
          _controller.reload();
        },
      ),
    );
  }

  OverlayToolItem _findTool(String id) {
    return kMobileTools.firstWhere(
      (t) => t.id == id,
      orElse: () => kMobileTools.first,
    );
  }

  bool _sameTicker(String a, String b) {
    final sa = a.trim().toUpperCase();
    final sb = b.trim().toUpperCase();
    if (sa.isEmpty || sb.isEmpty) return false;
    final shortA = sa.contains(':') ? sa.split(':').last : sa;
    final shortB = sb.contains(':') ? sb.split(':').last : sb;
    return sa == sb || shortA == shortB;
  }

  @override
  Widget build(BuildContext context) {
    final palette = _palette;
    final activeTool = _findTool(_overlayState.tool);
    final isLandscape =
        MediaQuery.of(context).orientation == Orientation.landscape;
    final isVi = _overlayState.language == 'vi';
    final showContextBar = !_barCollapsed &&
        !_overlayState.nativeTvMode &&
        (_overlayState.isDrafting || _overlayState.selectedId != null);

    return Scaffold(
      backgroundColor: palette.bgBase,
      body: SafeArea(
        child: Stack(
          children: [
            Positioned.fill(
              child: WebViewWidget(controller: _controller),
            ),
            if (_isLoading)
              Positioned(
                top: 0,
                left: 0,
                right: 0,
                child: LinearProgressIndicator(
                  minHeight: 2.5,
                  color: palette.accent,
                  backgroundColor: Colors.transparent,
                ),
              ),
            if (_overlayState.syncActive &&
                _overlayState.syncTicker.isNotEmpty &&
                !_sameTicker(_overlayState.syncTicker, _overlayState.ticker))
              Positioned(
                top: 10,
                right: 12,
                child: Material(
                  color: Colors.transparent,
                  child: InkWell(
                    borderRadius: BorderRadius.circular(20),
                    onTap: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.backToSyncChart();',
                    ),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 6,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFF1E222D).withValues(alpha: 0.92),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: const Color(0xFF089981).withValues(alpha: 0.65),
                        ),
                        boxShadow: const [
                          BoxShadow(
                            color: Color(0x40000000),
                            blurRadius: 10,
                            offset: Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.keyboard_return_rounded,
                            size: 14,
                            color: Color(0xFF26C281),
                          ),
                          const SizedBox(width: 6),
                          Text(
                            _overlayState.syncTicker,
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: Color(0xFF26C281),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            if (!isLandscape) ...[
              // Floating Context Pill above bottom dock
              Positioned(
                left: 12,
                right: 12,
                bottom: _barCollapsed
                    ? 72
                    : (_overlayState.nativeTvMode ? 76 : 122),
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 180),
                  switchInCurve: Curves.easeOutCubic,
                  switchOutCurve: Curves.easeInCubic,
                  child: showContextBar
                      ? Center(
                          key: ValueKey(
                            _overlayState.isDrafting
                                ? 'draft_${activeTool.id}'
                                : 'sel_${_overlayState.selectedId}',
                          ),
                          child: _overlayState.isDrafting
                              ? _DraftContextPill(
                                  palette: palette,
                                  tool: activeTool,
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
                                  palette: palette,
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
                        )
                      : const SizedBox.shrink(),
                ),
              ),
              // Portrait Bottom Dock or Collapsed Pill
              if (_barCollapsed)
                Positioned(
                  right: 12,
                  bottom: 12,
                  child: _CollapsedDockPill(
                    palette: palette,
                    activeTool: activeTool,
                    nativeTvMode: _overlayState.nativeTvMode,
                    onExpand: () {
                      HapticFeedback.lightImpact();
                      setState(() => _barCollapsed = false);
                    },
                    onCursor: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.selectTool("cursor");',
                    ),
                  ),
                )
              else
                Positioned(
                  left: 10,
                  right: 10,
                  bottom: 10,
                  child: GestureDetector(
                    onVerticalDragEnd: (details) {
                      if ((details.primaryVelocity ?? 0) > 220) {
                        HapticFeedback.lightImpact();
                        setState(() => _barCollapsed = true);
                      }
                    },
                    child: _PortraitBottomDock(
                    palette: palette,
                    state: _overlayState,
                    activeTool: activeTool,
                    isInjected: _isInjected,
                    isVi: isVi,
                    findTool: _findTool,
                    onToggleNativeMode: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.toggleNativeMode();',
                    ),
                    onSelectTool: (id) => _callOverlay(
                      'window.__TV_DRAW_PRO__.selectTool(${jsonEncode(id)});',
                    ),
                    onOpenToolPicker: _openToolSheet,
                    onCycleMagnet: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.cycleMagnet();',
                    ),
                    onToggleStay: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.toggleStayMode();',
                    ),
                    onUndo: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.undo();',
                    ),
                    onRedo: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.redo();',
                    ),
                    onOpenMore: _openMoreSheet,
                    onCollapse: () {
                      HapticFeedback.lightImpact();
                      setState(() => _barCollapsed = true);
                    },
                  ),
                ),
                ),
            ] else ...[
              // Landscape: Floating Context Pill at bottom center
              if (showContextBar)
                Positioned(
                  left: 68,
                  right: 16,
                  bottom: 12,
                  child: Center(
                    child: _overlayState.isDrafting
                        ? _DraftContextPill(
                            palette: palette,
                            tool: activeTool,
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
                            palette: palette,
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
              // Landscape Left Rail or Collapsed Pill
              if (_barCollapsed)
                Positioned(
                  left: 12,
                  bottom: 12,
                  child: _CollapsedDockPill(
                    palette: palette,
                    activeTool: activeTool,
                    nativeTvMode: _overlayState.nativeTvMode,
                    onExpand: () {
                      HapticFeedback.lightImpact();
                      setState(() => _barCollapsed = false);
                    },
                    onCursor: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.selectTool("cursor");',
                    ),
                  ),
                )
              else
                Positioned(
                  left: 10,
                  top: 10,
                  bottom: 10,
                  child: _LandscapeLeftRail(
                    palette: palette,
                    state: _overlayState,
                    activeTool: activeTool,
                    onToggleNativeMode: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.toggleNativeMode();',
                    ),
                    onSelectCursor: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.selectTool("cursor");',
                    ),
                    onOpenToolPicker: _openToolSheet,
                    onCycleMagnet: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.cycleMagnet();',
                    ),
                    onToggleStay: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.toggleStayMode();',
                    ),
                    onUndo: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.undo();',
                    ),
                    onRedo: () => _callOverlay(
                      'window.__TV_DRAW_PRO__.redo();',
                    ),
                    onOpenMore: _openMoreSheet,
                    onCollapse: () {
                      HapticFeedback.lightImpact();
                      setState(() => _barCollapsed = true);
                    },
                  ),
                ),
            ],
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Portrait Floating Bottom Dock (Frosted Glass)
// ─────────────────────────────────────────────────────────────────────────────

class _PortraitBottomDock extends StatelessWidget {
  const _PortraitBottomDock({
    required this.palette,
    required this.state,
    required this.activeTool,
    required this.isInjected,
    required this.isVi,
    required this.findTool,
    required this.onToggleNativeMode,
    required this.onSelectTool,
    required this.onOpenToolPicker,
    required this.onCycleMagnet,
    required this.onToggleStay,
    required this.onUndo,
    required this.onRedo,
    required this.onOpenMore,
    required this.onCollapse,
  });

  final TvPalette palette;
  final OverlayStateSnapshot state;
  final OverlayToolItem activeTool;
  final bool isInjected;
  final bool isVi;
  final OverlayToolItem Function(String id) findTool;
  final VoidCallback onToggleNativeMode;
  final ValueChanged<String> onSelectTool;
  final VoidCallback onOpenToolPicker;
  final VoidCallback onCycleMagnet;
  final VoidCallback onToggleStay;
  final VoidCallback onUndo;
  final VoidCallback onRedo;
  final VoidCallback onOpenMore;
  final VoidCallback onCollapse;

  @override
  Widget build(BuildContext context) {
    final isDrawing = !state.nativeTvMode && state.tool != 'cursor';
    final isStrongMagnet = state.magnet && state.magnetMode == 'strong';

    return TvGlassBox(
      palette: palette,
      borderRadius: BorderRadius.circular(18),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (!state.nativeTvMode)
            _FavoritesStrip(
              palette: palette,
              activeToolId: state.tool,
              favorites: state.favorites,
              findTool: findTool,
              onSelectTool: onSelectTool,
              onOpenPicker: onOpenToolPicker,
            ),
          SizedBox(
            height: 52,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8),
              child: Row(
                children: [
                  _ModePillButton(
                    palette: palette,
                    nativeTvMode: state.nativeTvMode,
                    isVi: isVi,
                    onTap: onToggleNativeMode,
                  ),
                  const SizedBox(width: 6),
                  if (!state.nativeTvMode) ...[
                    _ToolTriggerButton(
                      palette: palette,
                      tool: activeTool,
                      isActive: isDrawing,
                      onTap: onOpenToolPicker,
                    ),
                    const Spacer(),
                    if (isDrawing)
                      _DockIconButton(
                        palette: palette,
                        iconId: 'cursor',
                        tooltip: isVi ? 'Con trỏ' : 'Cursor',
                        compact: true,
                        onTap: () => onSelectTool('cursor'),
                      ),
                    _DockIconButton(
                      palette: palette,
                      iconId: 'magnet',
                      tooltip: isVi ? 'Nam châm' : 'Magnet',
                      compact: true,
                      active: state.magnet,
                      activeColor:
                          isStrongMagnet ? palette.amber : palette.accentLight,
                      activeBg:
                          isStrongMagnet ? palette.amberTint : palette.accentTint,
                      badge: isStrongMagnet ? 'S' : null,
                      onTap: onCycleMagnet,
                    ),
                    _DockIconButton(
                      palette: palette,
                      iconId: 'stay',
                      tooltip: isVi ? 'Giữ chế độ vẽ' : 'Stay in drawing mode',
                      compact: true,
                      active: state.stayInDrawingMode,
                      onTap: onToggleStay,
                    ),
                    _DockIconButton(
                      palette: palette,
                      iconId: 'undo',
                      tooltip: isVi ? 'Hoàn tác' : 'Undo',
                      compact: true,
                      onTap: onUndo,
                    ),
                    _DockIconButton(
                      palette: palette,
                      iconId: 'redo',
                      tooltip: isVi ? 'Làm lại' : 'Redo',
                      compact: true,
                      onTap: onRedo,
                    ),
                  ] else
                    const Spacer(),
                  _DockIconButton(
                    palette: palette,
                    iconId: 'more',
                    tooltip: isVi ? 'Thêm' : 'More',
                    compact: true,
                    active: state.replayActive ||
                        state.drawingsHidden ||
                        state.lockAll,
                    onTap: onOpenMore,
                  ),
                  InkWell(
                    borderRadius: BorderRadius.circular(10),
                    onTap: onCollapse,
                    child: SizedBox(
                      width: 30,
                      height: 36,
                      child: Icon(
                        Icons.keyboard_arrow_down_rounded,
                        size: 20,
                        color: palette.textSecondary,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Landscape Left Rail (Frosted Glass)
// ─────────────────────────────────────────────────────────────────────────────

class _LandscapeLeftRail extends StatelessWidget {
  const _LandscapeLeftRail({
    required this.palette,
    required this.state,
    required this.activeTool,
    required this.onToggleNativeMode,
    required this.onSelectCursor,
    required this.onOpenToolPicker,
    required this.onCycleMagnet,
    required this.onToggleStay,
    required this.onUndo,
    required this.onRedo,
    required this.onOpenMore,
    required this.onCollapse,
  });

  final TvPalette palette;
  final OverlayStateSnapshot state;
  final OverlayToolItem activeTool;
  final VoidCallback onToggleNativeMode;
  final VoidCallback onSelectCursor;
  final VoidCallback onOpenToolPicker;
  final VoidCallback onCycleMagnet;
  final VoidCallback onToggleStay;
  final VoidCallback onUndo;
  final VoidCallback onRedo;
  final VoidCallback onOpenMore;
  final VoidCallback onCollapse;

  @override
  Widget build(BuildContext context) {
    final isDrawing = !state.nativeTvMode && state.tool != 'cursor';
    final isStrongMagnet = state.magnet && state.magnetMode == 'strong';

    return SizedBox(
      width: 52,
      child: TvGlassBox(
        palette: palette,
        borderRadius: BorderRadius.circular(16),
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(vertical: 8),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              InkWell(
                borderRadius: BorderRadius.circular(10),
                onTap: onToggleNativeMode,
                child: Container(
                  width: 38,
                  height: 30,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: state.nativeTvMode
                        ? palette.surfaceElevated
                        : palette.accentTint,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: state.nativeTvMode
                          ? palette.border
                          : palette.accent,
                    ),
                  ),
                  child: Text(
                    state.nativeTvMode ? 'TV' : 'NL',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: state.nativeTvMode
                          ? palette.textSecondary
                          : palette.accentLight,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 6),
              if (!state.nativeTvMode) ...[
                _DockIconButton(
                  palette: palette,
                  iconId: activeTool.id,
                  tooltip: activeTool.label,
                  active: isDrawing,
                  onTap: onOpenToolPicker,
                ),
                if (isDrawing)
                  _DockIconButton(
                    palette: palette,
                    iconId: 'cursor',
                    tooltip: 'Cursor',
                    onTap: onSelectCursor,
                  ),
                _DockIconButton(
                  palette: palette,
                  iconId: 'magnet',
                  tooltip: 'Magnet',
                  active: state.magnet,
                  activeColor:
                      isStrongMagnet ? palette.amber : palette.accentLight,
                  activeBg:
                      isStrongMagnet ? palette.amberTint : palette.accentTint,
                  badge: isStrongMagnet ? 'S' : null,
                  onTap: onCycleMagnet,
                ),
                _DockIconButton(
                  palette: palette,
                  iconId: 'stay',
                  tooltip: 'Stay in drawing mode',
                  active: state.stayInDrawingMode,
                  onTap: onToggleStay,
                ),
                Divider(
                  height: 12,
                  indent: 10,
                  endIndent: 10,
                  color: palette.borderSubtle,
                ),
                _DockIconButton(
                  palette: palette,
                  iconId: 'undo',
                  tooltip: 'Undo',
                  onTap: onUndo,
                ),
                _DockIconButton(
                  palette: palette,
                  iconId: 'redo',
                  tooltip: 'Redo',
                  onTap: onRedo,
                ),
              ],
              Divider(
                height: 12,
                indent: 10,
                endIndent: 10,
                color: palette.borderSubtle,
              ),
              _DockIconButton(
                palette: palette,
                iconId: 'more',
                tooltip: 'More',
                active:
                    state.replayActive || state.drawingsHidden || state.lockAll,
                onTap: onOpenMore,
              ),
              InkWell(
                borderRadius: BorderRadius.circular(10),
                onTap: onCollapse,
                child: SizedBox(
                  width: 40,
                  height: 36,
                  child: Icon(
                    Icons.chevron_left_rounded,
                    size: 20,
                    color: palette.textSecondary,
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

// ─────────────────────────────────────────────────────────────────────────────
// Dock Building Blocks
// ─────────────────────────────────────────────────────────────────────────────

class _ModePillButton extends StatelessWidget {
  const _ModePillButton({
    required this.palette,
    required this.nativeTvMode,
    required this.isVi,
    required this.onTap,
  });

  final TvPalette palette;
  final bool nativeTvMode;
  final bool isVi;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(11),
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          height: 36,
          padding: const EdgeInsets.symmetric(horizontal: 10),
          decoration: BoxDecoration(
            color: palette.surfaceElevated,
            borderRadius: BorderRadius.circular(11),
            border: Border.all(
              color: palette.borderSubtle,
              width: 1,
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              TvIcon(
                nativeTvMode ? 'cursor' : 'logo',
                size: 17,
                color:
                    nativeTvMode ? palette.textSecondary : palette.accentLight,
              ),
              const SizedBox(width: 5),
              Text(
                nativeTvMode ? 'TV' : (isVi ? 'Vẽ' : 'Draw'),
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: nativeTvMode
                      ? palette.textSecondary
                      : palette.textPrimary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ToolTriggerButton extends StatelessWidget {
  const _ToolTriggerButton({
    required this.palette,
    required this.tool,
    required this.isActive,
    required this.onTap,
  });

  final TvPalette palette;
  final OverlayToolItem tool;
  final bool isActive;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(11),
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          height: 36,
          padding: const EdgeInsets.symmetric(horizontal: 9),
          decoration: BoxDecoration(
            color: isActive ? palette.accentTint : palette.surfaceElevated,
            borderRadius: BorderRadius.circular(11),
            border: Border.all(
              color: isActive ? palette.accent : palette.borderSubtle,
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              TvIcon(
                tool.id,
                size: 19,
                color: isActive ? palette.accentLight : palette.textPrimary,
                hollowFillColor:
                    isActive ? palette.accentHollow : palette.surfaceElevated,
              ),
              const SizedBox(width: 3),
              Icon(
                Icons.keyboard_arrow_up_rounded,
                size: 16,
                color: isActive ? palette.accentLight : palette.textSecondary,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DockIconButton extends StatelessWidget {
  const _DockIconButton({
    required this.palette,
    required this.iconId,
    required this.tooltip,
    required this.onTap,
    this.active = false,
    this.compact = false,
    this.activeColor,
    this.activeBg,
    this.badge,
  });

  final TvPalette palette;
  final String iconId;
  final String tooltip;
  final VoidCallback onTap;
  final bool active;
  final bool compact;
  final Color? activeColor;
  final Color? activeBg;
  final String? badge;

  @override
  Widget build(BuildContext context) {
    final btnSize = compact ? 35.0 : 40.0;
    final fg = active ? (activeColor ?? palette.accentLight) : palette.textPrimary;
    final bg = active ? (activeBg ?? palette.accentTint) : Colors.transparent;
    return Center(
      child: Tooltip(
        message: tooltip,
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(10),
            onTap: onTap,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 150),
              width: btnSize,
              height: btnSize,
              margin: EdgeInsets.symmetric(horizontal: compact ? 0 : 2),
              decoration: BoxDecoration(
                color: bg,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Stack(
                alignment: Alignment.center,
                children: [
                  TvIcon(
                    iconId,
                    size: compact ? 19.5 : 21,
                    color: fg,
                    hollowFillColor: palette.surface,
                  ),
                  if (badge != null)
                    Positioned(
                      right: 2,
                      top: 2,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 3,
                          vertical: 0.5,
                        ),
                        decoration: BoxDecoration(
                          color: palette.amber,
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          badge!,
                          style: const TextStyle(
                            fontSize: 8,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                            height: 1.1,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Favorites Strip
// ─────────────────────────────────────────────────────────────────────────────

class _FavoritesStrip extends StatelessWidget {
  const _FavoritesStrip({
    required this.palette,
    required this.activeToolId,
    required this.favorites,
    required this.findTool,
    required this.onSelectTool,
    required this.onOpenPicker,
  });

  final TvPalette palette;
  final String activeToolId;
  final List<String> favorites;
  final OverlayToolItem Function(String id) findTool;
  final ValueChanged<String> onSelectTool;
  final VoidCallback onOpenPicker;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 38,
      decoration: BoxDecoration(
        border: Border(
          bottom: BorderSide(color: palette.borderSubtle, width: 1),
        ),
      ),
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        itemCount: favorites.length + 1,
        separatorBuilder: (_, __) => const SizedBox(width: 5),
        itemBuilder: (_, idx) {
          if (idx == favorites.length) {
            return InkWell(
              borderRadius: BorderRadius.circular(9),
              onTap: onOpenPicker,
              child: Container(
                width: 30,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: palette.surfaceElevated,
                  borderRadius: BorderRadius.circular(9),
                  border: Border.all(color: palette.borderSubtle),
                ),
                child: Icon(
                  Icons.add_rounded,
                  size: 17,
                  color: palette.textSecondary,
                ),
              ),
            );
          }
          final tool = findTool(favorites[idx]);
          final selected = tool.id == activeToolId;
          return Tooltip(
            message: tool.label,
            child: Material(
              color: Colors.transparent,
              child: InkWell(
                borderRadius: BorderRadius.circular(9),
                onTap: () => onSelectTool(tool.id),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 150),
                  padding: EdgeInsets.symmetric(
                    horizontal: selected ? 9 : 7,
                  ),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: selected
                        ? palette.accentTint
                        : palette.surfaceElevated,
                    borderRadius: BorderRadius.circular(9),
                    border: Border.all(
                      color: selected ? palette.accent : Colors.transparent,
                      width: 1,
                    ),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      TvIcon(
                        tool.id,
                        size: 17,
                        color: selected
                            ? palette.accentLight
                            : palette.textPrimary,
                        hollowFillColor: selected
                            ? palette.accentHollow
                            : palette.surfaceElevated,
                      ),
                      if (selected) ...[
                        const SizedBox(width: 5),
                        Text(
                          tool.label,
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                            color: palette.accentLight,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Collapsed Floating Pill (Frosted Glass)
// ─────────────────────────────────────────────────────────────────────────────

class _CollapsedDockPill extends StatelessWidget {
  const _CollapsedDockPill({
    required this.palette,
    required this.activeTool,
    required this.nativeTvMode,
    required this.onExpand,
    required this.onCursor,
  });

  final TvPalette palette;
  final OverlayToolItem activeTool;
  final bool nativeTvMode;
  final VoidCallback onExpand;
  final VoidCallback onCursor;

  @override
  Widget build(BuildContext context) {
    final isDrawing = !nativeTvMode && activeTool.id != 'cursor';
    return TvGlassBox(
      palette: palette,
      borderRadius: BorderRadius.circular(24),
      borderColor: isDrawing ? palette.accent : palette.border,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          InkWell(
            borderRadius: BorderRadius.circular(24),
            onTap: onExpand,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 10),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TvIcon(
                    nativeTvMode ? 'cursor' : activeTool.id,
                    size: 20,
                    color:
                        isDrawing ? palette.accentLight : palette.textPrimary,
                    hollowFillColor: palette.surface,
                  ),
                  const SizedBox(width: 6),
                  Icon(
                    Icons.keyboard_arrow_up_rounded,
                    size: 18,
                    color: palette.textSecondary,
                  ),
                ],
              ),
            ),
          ),
          if (isDrawing) ...[
            Container(width: 1, height: 22, color: palette.borderSubtle),
            InkWell(
              borderRadius: const BorderRadius.horizontal(
                right: Radius.circular(24),
              ),
              onTap: onCursor,
              child: Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 11, vertical: 10),
                child: TvIcon(
                  'close',
                  size: 17,
                  color: palette.textSecondary,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Floating Context Pills (Frosted Glass)
// ─────────────────────────────────────────────────────────────────────────────

class _SelectionContextPill extends StatelessWidget {
  const _SelectionContextPill({
    required this.palette,
    required this.locked,
    required this.isVi,
    required this.onSettings,
    required this.onClone,
    required this.onToggleLock,
    required this.onDelete,
    required this.onDeselect,
  });

  final TvPalette palette;
  final bool locked;
  final bool isVi;
  final VoidCallback onSettings;
  final VoidCallback onClone;
  final VoidCallback onToggleLock;
  final VoidCallback onDelete;
  final VoidCallback onDeselect;

  @override
  Widget build(BuildContext context) {
    return TvGlassBox(
      palette: palette,
      borderRadius: BorderRadius.circular(14),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            _ContextChipButton(
              palette: palette,
              iconId: 'settings',
              label: isVi ? 'Chỉnh sửa' : 'Style',
              onTap: onSettings,
            ),
            _ContextChipButton(
              palette: palette,
              iconId: 'clone',
              label: isVi ? 'Nhân bản' : 'Clone',
              onTap: onClone,
            ),
            _ContextChipButton(
              palette: palette,
              iconId: locked ? 'lock' : 'unlock',
              label: locked
                  ? (isVi ? 'Đã khóa' : 'Locked')
                  : (isVi ? 'Khóa' : 'Lock'),
              active: locked,
              onTap: onToggleLock,
            ),
            _ContextChipButton(
              palette: palette,
              iconId: 'trash',
              label: isVi ? 'Xóa' : 'Delete',
              color: palette.danger,
              onTap: onDelete,
            ),
            const SizedBox(width: 2),
            Container(width: 1, height: 20, color: palette.borderSubtle),
            InkWell(
              borderRadius: BorderRadius.circular(10),
              onTap: onDeselect,
              child: SizedBox(
                width: 36,
                height: 36,
                child: Center(
                  child: TvIcon(
                    'close',
                    size: 16,
                    color: palette.textSecondary,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DraftContextPill extends StatelessWidget {
  const _DraftContextPill({
    required this.palette,
    required this.tool,
    required this.isPathDraft,
    required this.isVi,
    required this.onFinish,
    required this.onCancel,
  });

  final TvPalette palette;
  final OverlayToolItem tool;
  final bool isPathDraft;
  final bool isVi;
  final VoidCallback onFinish;
  final VoidCallback onCancel;

  @override
  Widget build(BuildContext context) {
    return TvGlassBox(
      palette: palette,
      borderRadius: BorderRadius.circular(14),
      borderColor: palette.accent,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          TvIcon(
            tool.id,
            size: 18,
            color: palette.accentLight,
            hollowFillColor: palette.surface,
          ),
          const SizedBox(width: 8),
          Text(
            tool.label,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: palette.textPrimary,
            ),
          ),
          if (isPathDraft) ...[
            const SizedBox(width: 10),
            FilledButton(
              style: FilledButton.styleFrom(
                minimumSize: const Size(0, 32),
                padding: const EdgeInsets.symmetric(horizontal: 12),
                backgroundColor: palette.accent,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              onPressed: onFinish,
              child: Text(
                isVi ? 'Xong' : 'Done',
                style:
                    const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
              ),
            ),
          ],
          const SizedBox(width: 4),
          TextButton(
            style: TextButton.styleFrom(
              minimumSize: const Size(0, 32),
              padding: const EdgeInsets.symmetric(horizontal: 10),
              foregroundColor: palette.danger,
            ),
            onPressed: onCancel,
            child: Text(
              isVi ? 'Hủy' : 'Cancel',
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );
  }
}

class _ContextChipButton extends StatelessWidget {
  const _ContextChipButton({
    required this.palette,
    required this.iconId,
    required this.label,
    required this.onTap,
    this.active = false,
    this.color,
  });

  final TvPalette palette;
  final String iconId;
  final String label;
  final VoidCallback onTap;
  final bool active;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final fg = color ?? (active ? palette.accentLight : palette.textPrimary);
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(10),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              TvIcon(iconId, size: 17, color: fg),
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
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Tool Picker Bottom Sheet (2-Column Grid + Frosted Glass + Dark/Light)
// ─────────────────────────────────────────────────────────────────────────────

class _ToolPickerSheet extends StatefulWidget {
  const _ToolPickerSheet({
    required this.palette,
    required this.activeToolId,
    required this.favorites,
    required this.drawingCount,
    required this.isVi,
    required this.onSelect,
    required this.onToggleFavorite,
  });

  final TvPalette palette;
  final String activeToolId;
  final List<String> favorites;
  final int drawingCount;
  final bool isVi;
  final ValueChanged<String> onSelect;
  final ValueChanged<String> onToggleFavorite;

  @override
  State<_ToolPickerSheet> createState() => _ToolPickerSheetState();
}

class _ToolPickerSheetState extends State<_ToolPickerSheet> {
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

  final TextEditingController _searchCtrl = TextEditingController();
  late final Set<String> _favSet;
  String _category = 'All';
  String _query = '';

  @override
  void initState() {
    super.initState();
    _favSet = widget.favorites.toSet();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.palette;
    final q = _query.toLowerCase();
    final filtered = kMobileTools.where((item) {
      if (_category == 'Favorites' && !_favSet.contains(item.id)) {
        return false;
      } else if (_category != 'All' &&
          _category != 'Favorites' &&
          item.category != _category) {
        return false;
      }
      if (q.isEmpty) return true;
      return item.label.toLowerCase().contains(q) ||
          item.category.toLowerCase().contains(q) ||
          item.id.toLowerCase().contains(q);
    }).toList();

    return DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.72,
      minChildSize: 0.45,
      maxChildSize: 0.92,
      builder: (ctx, scrollCtrl) => TvGlassBox(
        palette: p,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(22)),
        blurSigma: 16,
        child: Column(
          children: [
            const SizedBox(height: 10),
            Container(
              width: 38,
              height: 4,
              decoration: BoxDecoration(
                color: p.border,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
              child: Row(
                children: [
                  const TvIcon('logo', size: 22),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      widget.isVi ? 'Công cụ vẽ' : 'Drawing Tools',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                        color: p.textPrimary,
                      ),
                    ),
                  ),
                  if (widget.drawingCount > 0)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: p.surfaceElevated,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: p.borderSubtle),
                      ),
                      child: Text(
                        '${widget.drawingCount}',
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: p.textSecondary,
                        ),
                      ),
                    ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
              child: TextField(
                controller: _searchCtrl,
                onChanged: (v) => setState(() => _query = v.trim()),
                style: TextStyle(color: p.textPrimary, fontSize: 14),
                decoration: InputDecoration(
                  hintText: widget.isVi
                      ? 'Tìm công cụ vẽ...'
                      : 'Search drawing tools...',
                  hintStyle: TextStyle(color: p.textMuted),
                  prefixIcon: Icon(
                    Icons.search_rounded,
                    size: 20,
                    color: p.textSecondary,
                  ),
                  suffixIcon: _query.isEmpty
                      ? null
                      : IconButton(
                          icon: Icon(
                            Icons.close_rounded,
                            size: 18,
                            color: p.textSecondary,
                          ),
                          onPressed: () {
                            _searchCtrl.clear();
                            setState(() => _query = '');
                          },
                        ),
                  filled: true,
                  fillColor: p.bgBase,
                  isDense: true,
                  contentPadding: const EdgeInsets.symmetric(vertical: 11),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: BorderSide(color: p.borderSubtle),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: BorderSide(color: p.borderSubtle),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: BorderSide(color: p.accent),
                  ),
                ),
              ),
            ),
            SizedBox(
              height: 36,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: _categories.length,
                separatorBuilder: (_, __) => const SizedBox(width: 6),
                itemBuilder: (_, idx) {
                  final cat = _categories[idx];
                  final active = _category == cat;
                  return InkWell(
                    borderRadius: BorderRadius.circular(10),
                    onTap: () => setState(() => _category = cat),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 140),
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: active ? p.accentTint : p.surfaceElevated,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                          color: active ? p.accent : p.borderSubtle,
                        ),
                      ),
                      child: Text(
                        cat,
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight:
                              active ? FontWeight.w600 : FontWeight.w500,
                          color: active ? p.accentLight : p.textSecondary,
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 12),
            Expanded(
              child: GridView.builder(
                controller: scrollCtrl,
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 20),
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2,
                  mainAxisSpacing: 8,
                  crossAxisSpacing: 8,
                  childAspectRatio: 2.85,
                ),
                itemCount: filtered.length,
                itemBuilder: (_, idx) {
                  final item = filtered[idx];
                  final isSelected = item.id == widget.activeToolId;
                  final isFav = _favSet.contains(item.id);
                  return Material(
                    color: Colors.transparent,
                    child: InkWell(
                      borderRadius: BorderRadius.circular(12),
                      onTap: () => widget.onSelect(item.id),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 140),
                        padding: const EdgeInsets.fromLTRB(10, 6, 4, 6),
                        decoration: BoxDecoration(
                          color: isSelected ? p.accentTint : p.surfaceElevated,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: isSelected ? p.accent : p.borderSubtle,
                          ),
                        ),
                        child: Row(
                          children: [
                            TvIcon(
                              item.id,
                              size: 21,
                              color:
                                  isSelected ? p.accentLight : p.textPrimary,
                              hollowFillColor: isSelected
                                  ? p.accentHollow
                                  : p.surfaceElevated,
                            ),
                            const SizedBox(width: 9),
                            Expanded(
                              child: Text(
                                item.label,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 12.5,
                                  fontWeight: isSelected
                                      ? FontWeight.w600
                                      : FontWeight.w500,
                                  color: isSelected
                                      ? p.accentLight
                                      : p.textPrimary,
                                ),
                              ),
                            ),
                            if (item.id != 'cursor')
                              InkWell(
                                borderRadius: BorderRadius.circular(8),
                                onTap: () {
                                  HapticFeedback.selectionClick();
                                  setState(() {
                                    if (isFav) {
                                      _favSet.remove(item.id);
                                    } else {
                                      _favSet.add(item.id);
                                    }
                                  });
                                  widget.onToggleFavorite(item.id);
                                },
                                child: Padding(
                                  padding: const EdgeInsets.all(6),
                                  child: Icon(
                                    isFav
                                        ? Icons.star_rounded
                                        : Icons.star_outline_rounded,
                                    size: 17,
                                    color: isFav ? p.amber : p.textMuted,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// More & Actions Bottom Sheet (Dark/Light Toggle + Frosted Glass)
// ─────────────────────────────────────────────────────────────────────────────

class _MoreActionsSheet extends StatelessWidget {
  const _MoreActionsSheet({
    required this.palette,
    required this.state,
    required this.isVi,
    required this.onToggleTheme,
    required this.onOpenQrSync,
    required this.onReplay,
    required this.onToggleHide,
    required this.onToggleLock,
    required this.onSettings,
    required this.onExport,
    required this.onImport,
    required this.onReload,
  });

  final TvPalette palette;
  final OverlayStateSnapshot state;
  final bool isVi;
  final VoidCallback onToggleTheme;
  final VoidCallback onOpenQrSync;
  final VoidCallback onReplay;
  final VoidCallback onToggleHide;
  final VoidCallback onToggleLock;
  final VoidCallback onSettings;
  final VoidCallback onExport;
  final VoidCallback onImport;
  final VoidCallback onReload;

  @override
  Widget build(BuildContext context) {
    final p = palette;
    return TvGlassBox(
      palette: p,
      borderRadius: const BorderRadius.vertical(top: Radius.circular(22)),
      blurSigma: 16,
      child: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 38,
                  height: 4,
                  decoration: BoxDecoration(
                    color: p.border,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              // Manual Dark / Light Theme Switcher
              Material(
                color: Colors.transparent,
                child: InkWell(
                  borderRadius: BorderRadius.circular(13),
                  onTap: onToggleTheme,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 12,
                    ),
                    decoration: BoxDecoration(
                      color: p.surfaceElevated,
                      borderRadius: BorderRadius.circular(13),
                      border: Border.all(color: p.borderSubtle),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          p.isDark
                              ? Icons.dark_mode_rounded
                              : Icons.light_mode_rounded,
                          size: 20,
                          color: p.accentLight,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            isVi ? 'Giao diện' : 'Theme',
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w600,
                              color: p.textPrimary,
                            ),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: p.accentTint,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: p.accent),
                          ),
                          child: Text(
                            p.isDark
                                ? (isVi ? 'Tối (Dark)' : 'Dark')
                                : (isVi ? 'Sáng (Light)' : 'Light'),
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: p.accentLight,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              // Quick 2x2 Action Grid
              Row(
                children: [
                  Expanded(
                    child: _QuickActionTile(
                      palette: p,
                      iconId: 'replay',
                      label: state.replayActive
                          ? (isVi ? 'Thoát Replay' : 'Exit Replay')
                          : 'Bar Replay',
                      active: state.replayActive,
                      onTap: onReplay,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _QuickActionTile(
                      palette: p,
                      iconId: state.drawingsHidden ? 'eye' : 'eyeOff',
                      label: state.drawingsHidden
                          ? (isVi ? 'Hiện nét vẽ' : 'Show Drawings')
                          : (isVi ? 'Ẩn nét vẽ' : 'Hide Drawings'),
                      active: state.drawingsHidden,
                      onTap: onToggleHide,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: _QuickActionTile(
                      palette: p,
                      iconId: state.lockAll ? 'unlock' : 'lock',
                      label: state.lockAll
                          ? (isVi ? 'Mở khóa hết' : 'Unlock All')
                          : (isVi ? 'Khóa tất cả' : 'Lock All'),
                      active: state.lockAll,
                      onTap: onToggleLock,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _QuickActionTile(
                      palette: p,
                      iconId: 'settings',
                      label: isVi ? 'Cài đặt' : 'Settings',
                      onTap: onSettings,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              // Grouped Utility Actions
              Container(
                decoration: BoxDecoration(
                  color: p.surfaceElevated,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: p.borderSubtle),
                ),
                child: Column(
                  children: [
                    _SheetActionRow(
                      palette: p,
                      icon: Icons.qr_code_2_rounded,
                      label: isVi
                          ? 'Đồng bộ QR (2 chiều / Nhận phòng)'
                          : 'QR Sync (Live / Join Room)',
                      onTap: onOpenQrSync,
                    ),
                    Divider(height: 1, color: p.borderSubtle),
                    _SheetActionRow(
                      palette: p,
                      icon: Icons.copy_all_rounded,
                      label: isVi
                          ? 'Xuất nét vẽ (Copy JSON)'
                          : 'Export Drawings (Copy JSON)',
                      onTap: onExport,
                    ),
                    Divider(height: 1, color: p.borderSubtle),
                    _SheetActionRow(
                      palette: p,
                      icon: Icons.paste_rounded,
                      label: isVi
                          ? 'Nhập nét vẽ (Paste JSON)'
                          : 'Import Drawings (Paste JSON)',
                      onTap: onImport,
                    ),
                    Divider(height: 1, color: p.borderSubtle),
                    _SheetActionRow(
                      palette: p,
                      icon: Icons.refresh_rounded,
                      label: isVi
                          ? 'Tải lại biểu đồ & Inject lại'
                          : 'Reload Chart & Re-inject',
                      onTap: onReload,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _QuickActionTile extends StatelessWidget {
  const _QuickActionTile({
    required this.palette,
    required this.iconId,
    required this.label,
    required this.onTap,
    this.active = false,
  });

  final TvPalette palette;
  final String iconId;
  final String label;
  final VoidCallback onTap;
  final bool active;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(13),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 13),
          decoration: BoxDecoration(
            color: active ? palette.accentTint : palette.surfaceElevated,
            borderRadius: BorderRadius.circular(13),
            border: Border.all(
              color: active ? palette.accent : palette.borderSubtle,
            ),
          ),
          child: Row(
            children: [
              TvIcon(
                iconId,
                size: 20,
                color: active ? palette.accentLight : palette.textPrimary,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: active ? palette.accentLight : palette.textPrimary,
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

class _SheetActionRow extends StatelessWidget {
  const _SheetActionRow({
    required this.palette,
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final TvPalette palette;
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
        child: Row(
          children: [
            Icon(icon, size: 19, color: palette.textSecondary),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                label,
                style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w500,
                  color: palette.textPrimary,
                ),
              ),
            ),
            Icon(
              Icons.chevron_right_rounded,
              size: 18,
              color: palette.textMuted,
            ),
          ],
        ),
      ),
    );
  }
}
