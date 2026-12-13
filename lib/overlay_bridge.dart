import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';

class OverlayStateSnapshot {
  const OverlayStateSnapshot({
    this.tool = 'cursor',
    this.visible = true,
    this.nativeTvMode = false,
    this.magnet = false,
    this.magnetMode = 'weak',
    this.stayInDrawingMode = false,
    this.lockAll = false,
    this.drawingsHidden = false,
    this.ticker = 'DEFAULT',
    this.count = 0,
    this.selectedId,
    this.selectedLocked = false,
    this.isDrafting = false,
    this.isPathDraft = false,
    this.replayActive = false,
    this.language = 'en',
    this.syncActive = false,
    this.syncTicker = '',
    this.syncPeerConnected = false,
    this.favorites = const [
      'trend',
      'hline',
      'fibo',
      'box',
      'channel',
      'long',
      'short',
      'text',
    ],
  });

  final String tool;
  final bool visible;
  final bool nativeTvMode;
  final bool magnet;
  final String magnetMode;
  final bool stayInDrawingMode;
  final bool lockAll;
  final bool drawingsHidden;
  final String ticker;
  final int count;
  final String? selectedId;
  final bool selectedLocked;
  final bool isDrafting;
  final bool isPathDraft;
  final bool replayActive;
  final String language;
  final bool syncActive;
  final String syncTicker;
  final bool syncPeerConnected;
  final List<String> favorites;

  factory OverlayStateSnapshot.fromJson(String raw) {
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! Map<String, dynamic>) {
        return const OverlayStateSnapshot();
      }
      final rawFavs = decoded['favorites'];
      final favs = rawFavs is List
          ? rawFavs.map((e) => e.toString()).toList()
          : const [
              'trend',
              'hline',
              'fibo',
              'box',
              'channel',
              'long',
              'short',
              'text',
            ];
      final rawSel = decoded['selectedId'];
      return OverlayStateSnapshot(
        tool: (decoded['tool'] as String?) ?? 'cursor',
        visible: (decoded['visible'] as bool?) ?? true,
        nativeTvMode: (decoded['nativeTvMode'] as bool?) ?? false,
        magnet: (decoded['magnet'] as bool?) ?? false,
        magnetMode: (decoded['magnetMode'] as String?) ?? 'weak',
        stayInDrawingMode: (decoded['stayInDrawingMode'] as bool?) ?? false,
        lockAll: (decoded['lockAll'] as bool?) ?? false,
        drawingsHidden: (decoded['drawingsHidden'] as bool?) ?? false,
        ticker: (decoded['ticker'] as String?) ?? 'DEFAULT',
        count: (decoded['count'] as num?)?.toInt() ?? 0,
        selectedId: rawSel == null ? null : rawSel.toString(),
        selectedLocked: (decoded['selectedLocked'] as bool?) ?? false,
        isDrafting: (decoded['isDrafting'] as bool?) ?? false,
        isPathDraft: (decoded['isPathDraft'] as bool?) ?? false,
        replayActive: (decoded['replayActive'] as bool?) ?? false,
        language: (decoded['language'] as String?) ?? 'en',
        syncActive: (decoded['syncActive'] as bool?) ?? false,
        syncTicker: (decoded['syncTicker'] as String?) ?? '',
        syncPeerConnected: (decoded['syncPeerConnected'] as bool?) ?? false,
        favorites: favs,
      );
    } catch (_) {
      return const OverlayStateSnapshot();
    }
  }
}

class OverlayToolItem {
  const OverlayToolItem(this.id, this.label, this.category, this.icon);

  final String id;
  final String label;
  final String category;
  final IconData icon;
}

const List<OverlayToolItem> kMobileTools = [
  OverlayToolItem('cursor', 'Cursor', 'General', Icons.near_me_outlined),
  OverlayToolItem('eraser', 'Eraser', 'General', Icons.auto_fix_off_outlined),
  OverlayToolItem('trend', 'Trend Line', 'Lines', Icons.show_chart),
  OverlayToolItem('ray', 'Ray', 'Lines', Icons.trending_up),
  OverlayToolItem('infoline', 'Info Line', 'Lines', Icons.info_outline),
  OverlayToolItem('ext', 'Extended Line', 'Lines', Icons.horizontal_rule),
  OverlayToolItem('trendangle', 'Trend Angle', 'Lines', Icons.architecture),
  OverlayToolItem('arrow', 'Arrow', 'Lines', Icons.call_made),
  OverlayToolItem('hline', 'Horizontal Line', 'Lines', Icons.remove),
  OverlayToolItem('hray', 'Horizontal Ray', 'Lines', Icons.arrow_right_alt),
  OverlayToolItem('vline', 'Vertical Line', 'Lines', Icons.more_vert),
  OverlayToolItem('cross', 'Cross Line', 'Lines', Icons.add),
  OverlayToolItem('channel', 'Parallel Channel', 'Channels', Icons.view_stream_outlined),
  OverlayToolItem('flatchannel', 'Flat Top/Bottom', 'Channels', Icons.call_split),
  OverlayToolItem('disjointchannel', 'Disjoint Channel', 'Channels', Icons.compare_arrows),
  OverlayToolItem('regression', 'Regression Trend', 'Channels', Icons.stacked_line_chart),
  OverlayToolItem('pitchfork', 'Pitchfork', 'Fib & Gann', Icons.fork_right),
  OverlayToolItem('fibo', 'Fib Retracement', 'Fib & Gann', Icons.format_list_numbered),
  OverlayToolItem('fibext', 'Trend-Based Fib', 'Fib & Gann', Icons.timeline),
  OverlayToolItem('fibchannel', 'Fib Channel', 'Fib & Gann', Icons.linear_scale),
  OverlayToolItem('fibtime', 'Fib Time Zone', 'Fib & Gann', Icons.view_column_outlined),
  OverlayToolItem('gannbox', 'Gann Box', 'Fib & Gann', Icons.grid_4x4),
  OverlayToolItem('gannfan', 'Gann Fan', 'Fib & Gann', Icons.wifi_tethering),
  OverlayToolItem('long', 'Long Position', 'Trading', Icons.north_east),
  OverlayToolItem('short', 'Short Position', 'Trading', Icons.south_east),
  OverlayToolItem('forecast', 'Forecast', 'Trading', Icons.query_stats),
  OverlayToolItem('anchoredvwap', 'Anchored VWAP', 'Trading', Icons.waves),
  OverlayToolItem('frvp', 'Fixed Range Volume', 'Trading', Icons.equalizer),
  OverlayToolItem('anchoredvp', 'Anchored Volume', 'Trading', Icons.bar_chart),
  OverlayToolItem('barspattern', 'Bars Pattern', 'Trading', Icons.candlestick_chart),
  OverlayToolItem('measure', 'Price Range', 'Trading', Icons.straighten),
  OverlayToolItem('daterange', 'Date Range', 'Trading', Icons.date_range),
  OverlayToolItem('datepricerange', 'Date & Price Range', 'Trading', Icons.aspect_ratio),
  OverlayToolItem('box', 'Rectangle', 'Shapes', Icons.crop_square),
  OverlayToolItem('circle', 'Circle', 'Shapes', Icons.circle_outlined),
  OverlayToolItem('ellipse', 'Ellipse', 'Shapes', Icons.panorama_fish_eye),
  OverlayToolItem('triangle', 'Triangle', 'Shapes', Icons.change_history),
  OverlayToolItem('arc', 'Arc', 'Shapes', Icons.looks),
  OverlayToolItem('curve', 'Curve', 'Shapes', Icons.gesture),
  OverlayToolItem('path', 'Path', 'Shapes', Icons.polyline),
  OverlayToolItem('brush', 'Brush', 'Shapes', Icons.brush_outlined),
  OverlayToolItem('highlighter', 'Highlighter', 'Shapes', Icons.highlight),
  OverlayToolItem('text', 'Text', 'Annotation', Icons.text_fields),
  OverlayToolItem('textnote', 'Text Note', 'Annotation', Icons.note_alt_outlined),
  OverlayToolItem('pricenote', 'Price Note', 'Annotation', Icons.sell_outlined),
  OverlayToolItem('note', 'Note', 'Annotation', Icons.sticky_note_2_outlined),
  OverlayToolItem('callout', 'Callout', 'Annotation', Icons.chat_bubble_outline),
  OverlayToolItem('comment', 'Comment', 'Annotation', Icons.comment_outlined),
  OverlayToolItem('pricelabel', 'Price Label', 'Annotation', Icons.label_outline),
  OverlayToolItem('signpost', 'Signpost', 'Annotation', Icons.signpost_outlined),
  OverlayToolItem('flag', 'Flag Mark', 'Annotation', Icons.flag_outlined),
  OverlayToolItem('table', 'Table', 'Annotation', Icons.table_chart_outlined),
  OverlayToolItem('arrowup', 'Arrow Up', 'Annotation', Icons.arrow_upward),
  OverlayToolItem('arrowdown', 'Arrow Down', 'Annotation', Icons.arrow_downward),
  OverlayToolItem('xabcd', 'XABCD Pattern', 'Patterns', Icons.hub_outlined),
  OverlayToolItem('cypher', 'Cypher Pattern', 'Patterns', Icons.share_outlined),
  OverlayToolItem('abcd', 'ABCD Pattern', 'Patterns', Icons.show_chart),
  OverlayToolItem('headshoulders', 'Head & Shoulders', 'Patterns', Icons.terrain_outlined),
  OverlayToolItem('elliott12345', 'Elliott Impulse', 'Patterns', Icons.ssid_chart),
];

class OverlayStorage {
  static const String _fileName = 'tv-drawings.json';

  Future<File> _targetFile() async {
    final dir = await getApplicationDocumentsDirectory();
    return File('${dir.path}${Platform.pathSeparator}$_fileName');
  }

  Future<String> loadSeedJson() async {
    try {
      final file = await _targetFile();
      if (!await file.exists()) return '{}';
      final raw = (await file.readAsString()).trim();
      if (raw.isEmpty) return '{}';
      final decoded = jsonDecode(raw);
      if (decoded is Map<String, dynamic>) return raw;
      return '{}';
    } catch (_) {
      return '{}';
    }
  }

  Future<void> saveDrawingsAtomic(String payload) async {
    try {
      final decoded = jsonDecode(payload);
      if (decoded is! Map<String, dynamic>) return;
      final file = await _targetFile();
      final tmp = File('${file.path}.tmp');
      await tmp.writeAsString(payload, flush: true);
      try {
        await tmp.rename(file.path);
      } catch (_) {
        await file.writeAsString(payload, flush: true);
        if (await tmp.exists()) await tmp.delete();
      }
    } catch (_) {}
  }
}

class OverlayScriptLoader {
  static const List<String> _assetFiles = [
    'assets/core/state.js',
    'assets/i18n/en.js',
    'assets/i18n/vi.js',
    'assets/core/anchor.js',
    'assets/core/qr.js',
    'assets/ui/styles.js',
    'assets/ui/bars.js',
    'assets/ui/shapes/lines.js',
    'assets/ui/shapes/geometry.js',
    'assets/ui/shapes/fib.js',
    'assets/ui/shapes/trading.js',
    'assets/ui/modal.js',
    'assets/draw/hit.js',
    'assets/draw/render.js',
    'assets/core/events.js',
  ];

  String? _cachedBundle;

  Future<String> buildBootstrapScript(String seedJson) async {
    _cachedBundle ??= (await Future.wait(
      _assetFiles.map((path) => rootBundle.loadString(path, cache: false)),
    ))
        .join('\n');

    final bridge = '''
window.__TV_DRAW_MOBILE__ = true;
window.__TV_DRAW_DISK_SEED__ = $seedJson;
window.tvDrawBridge = function(payload) {
  if (window.NoLineLimitSave) window.NoLineLimitSave.postMessage(String(payload));
};
window.tvDrawStateChanged = function(payload) {
  if (window.NoLineLimitState) window.NoLineLimitState.postMessage(String(payload));
};
window.tvDrawLog = function(payload) {
  if (window.NoLineLimitLog) window.NoLineLimitLog.postMessage(String(payload));
};
''';

    return '$bridge\n$_cachedBundle';
  }
}
