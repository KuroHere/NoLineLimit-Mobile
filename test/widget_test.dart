import 'package:flutter_test/flutter_test.dart';
import 'package:nolinelimit_mobile/overlay_bridge.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('OverlayStateSnapshot parses valid and fallback payloads', () {
    final parsed = OverlayStateSnapshot.fromJson(
      '{"tool":"trend","magnet":true,"magnetMode":"strong","count":5,"ticker":"BTCUSDT","selectedId":"42","selectedLocked":true,"isDrafting":true,"isPathDraft":true,"replayActive":true,"language":"vi","favorites":["trend","fibo"]}',
    );
    expect(parsed.tool, 'trend');
    expect(parsed.magnet, isTrue);
    expect(parsed.magnetMode, 'strong');
    expect(parsed.count, 5);
    expect(parsed.ticker, 'BTCUSDT');
    expect(parsed.selectedId, '42');
    expect(parsed.selectedLocked, isTrue);
    expect(parsed.isDrafting, isTrue);
    expect(parsed.isPathDraft, isTrue);
    expect(parsed.replayActive, isTrue);
    expect(parsed.language, 'vi');
    expect(parsed.favorites, ['trend', 'fibo']);

    final fallback = OverlayStateSnapshot.fromJson('not-json');
    expect(fallback.tool, 'cursor');
    expect(fallback.count, 0);
    expect(fallback.selectedId, isNull);
    expect(fallback.favorites, isNotEmpty);
  });

  test('kMobileTools uses canonical overlay tool IDs', () {
    final ids = kMobileTools.map((t) => t.id).toSet();
    expect(ids, contains('ext'));
    expect(ids, contains('elliott12345'));
    expect(ids, isNot(contains('extline')));
    expect(ids, isNot(contains('elliottimpulse')));
  });

  test('OverlayScriptLoader bundles all shared JS assets with mobile bridge', () async {
    final loader = OverlayScriptLoader();
    final script = await loader.buildBootstrapScript('{"BTCUSDT":[]}');
    expect(script, contains('window.__TV_DRAW_MOBILE__ = true;'));
    expect(script, contains('window.__TV_DRAW_DISK_SEED__ = {"BTCUSDT":[]};'));
    expect(script, contains('window.tvDrawBridge'));
    expect(script, contains('window.__TV_DRAW_PRO__'));
  });
}
