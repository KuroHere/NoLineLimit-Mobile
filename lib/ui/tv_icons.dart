import 'dart:math' as math;
import 'dart:ui';
import 'package:flutter/material.dart';

/// Theme palette matching NoLineLimit Desktop (Dark & Light) with glass tokens.
class TvPalette {
  const TvPalette({
    required this.isDark,
    required this.bgBase,
    required this.surface,
    required this.surfaceGlass,
    required this.surfaceElevated,
    required this.border,
    required this.borderSubtle,
    required this.accent,
    required this.accentLight,
    required this.accentTint,
    required this.accentHollow,
    required this.textPrimary,
    required this.textSecondary,
    required this.textMuted,
    required this.danger,
    required this.amber,
    required this.amberTint,
    required this.shadow,
  });

  final bool isDark;
  final Color bgBase;
  final Color surface;
  final Color surfaceGlass;
  final Color surfaceElevated;
  final Color border;
  final Color borderSubtle;
  final Color accent;
  final Color accentLight;
  final Color accentTint;
  final Color accentHollow;
  final Color textPrimary;
  final Color textSecondary;
  final Color textMuted;
  final Color danger;
  final Color amber;
  final Color amberTint;
  final Color shadow;

  static const TvPalette dark = TvPalette(
    isDark: true,
    bgBase: Color(0xFF131722),
    surface: Color(0xFF1C1E24),
    surfaceGlass: Color(0xC81A1C22),
    surfaceElevated: Color(0xFF25272D),
    border: Color(0x24FFFFFF),
    borderSubtle: Color(0x16FFFFFF),
    accent: Color(0xFF2962FF),
    accentLight: Color(0xFF5B9CF6),
    accentTint: Color(0x332962FF),
    accentHollow: Color(0xFF1C2742),
    textPrimary: Color(0xFFE5E9F0),
    textSecondary: Color(0xFF9598A1),
    textMuted: Color(0xFF787B86),
    danger: Color(0xFFF23645),
    amber: Color(0xFFF5B731),
    amberTint: Color(0x2DF5B731),
    shadow: Color(0x66000000),
  );

  static const TvPalette light = TvPalette(
    isDark: false,
    bgBase: Color(0xFFF8F9FD),
    surface: Color(0xFFFFFFFF),
    surfaceGlass: Color(0xCCFFFFFF),
    surfaceElevated: Color(0xFFF0F3FA),
    border: Color(0x1F131722),
    borderSubtle: Color(0x14131722),
    accent: Color(0xFF2962FF),
    accentLight: Color(0xFF2962FF),
    accentTint: Color(0x1F2962FF),
    accentHollow: Color(0xFFE3ECFF),
    textPrimary: Color(0xFF131722),
    textSecondary: Color(0xFF5D6475),
    textMuted: Color(0xFF8C93A4),
    danger: Color(0xFFF23645),
    amber: Color(0xFFD99000),
    amberTint: Color(0x24F5B731),
    shadow: Color(0x24000000),
  );
}

/// Backward-compatible static color tokens (Dark defaults).
abstract final class TvColors {
  static const Color bgBase = Color(0xFF131722);
  static const Color surface = Color(0xFF1C1E24);
  static const Color surfaceGlass = Color(0xC81A1C22);
  static const Color surfaceElevated = Color(0xFF25272D);
  static const Color border = Color(0x24FFFFFF);
  static const Color borderSubtle = Color(0x16FFFFFF);

  static const Color accent = Color(0xFF2962FF);
  static const Color accentLight = Color(0xFF5B9CF6);
  static const Color accentTint = Color(0x332962FF);

  static const Color textPrimary = Color(0xFFE5E9F0);
  static const Color textSecondary = Color(0xFF9598A1);
  static const Color textMuted = Color(0xFF787B86);

  static const Color danger = Color(0xFFF23645);
  static const Color dangerTint = Color(0x26F23645);
  static const Color amber = Color(0xFFF5B731);
  static const Color amberTint = Color(0x2DF5B731);
  static const Color bull = Color(0xFF089981);
}

/// Subtle frosted-glass container for floating docks, pills, and sheets.
class TvGlassBox extends StatelessWidget {
  const TvGlassBox({
    super.key,
    required this.palette,
    required this.child,
    this.borderRadius = const BorderRadius.all(Radius.circular(18)),
    this.borderColor,
    this.blurSigma = 12,
    this.padding,
  });

  final TvPalette palette;
  final Widget child;
  final BorderRadius borderRadius;
  final Color? borderColor;
  final double blurSigma;
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        borderRadius: borderRadius,
        boxShadow: [
          BoxShadow(
            color: palette.shadow,
            blurRadius: 18,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: borderRadius,
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: blurSigma, sigmaY: blurSigma),
          child: Container(
            padding: padding,
            decoration: BoxDecoration(
              color: palette.surfaceGlass,
              borderRadius: borderRadius,
              border: Border.all(
                color: borderColor ?? palette.border,
                width: 1,
              ),
            ),
            child: child,
          ),
        ),
      ),
    );
  }
}

/// Crisp TradingView-style 28x28 vector icon rendered via CustomPainter.
class TvIcon extends StatelessWidget {
  const TvIcon(
    this.id, {
    super.key,
    this.size = 20,
    this.color,
    this.hollowFillColor = TvColors.surface,
    this.strokeWidth = 1.45,
  });

  final String id;
  final double size;
  final Color? color;
  final Color hollowFillColor;
  final double strokeWidth;

  @override
  Widget build(BuildContext context) {
    final resolvedColor =
        color ?? IconTheme.of(context).color ?? TvColors.textPrimary;
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(
        painter: _TvIconPainter(
          id: id,
          color: resolvedColor,
          hollowFillColor: hollowFillColor,
          strokeWidth: strokeWidth,
        ),
      ),
    );
  }
}

class _TvIconPainter extends CustomPainter {
  const _TvIconPainter({
    required this.id,
    required this.color,
    required this.hollowFillColor,
    required this.strokeWidth,
  });

  final String id;
  final Color color;
  final Color hollowFillColor;
  final double strokeWidth;

  @override
  void paint(Canvas canvas, Size size) {
    final scale = math.min(size.width, size.height) / 28.0;
    canvas.save();
    canvas.scale(scale, scale);

    final stroke = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    final fill = Paint()
      ..color = color
      ..style = PaintingStyle.fill;

    final hollow = Paint()
      ..color = hollowFillColor
      ..style = PaintingStyle.fill;

    void line(double x1, double y1, double x2, double y2, [Paint? p]) {
      canvas.drawLine(Offset(x1, y1), Offset(x2, y2), p ?? stroke);
    }

    void dashedLine(
      double x1,
      double y1,
      double x2,
      double y2, {
      double dash = 2.0,
      double gap = 2.0,
    }) {
      final dx = x2 - x1;
      final dy = y2 - y1;
      final dist = math.sqrt(dx * dx + dy * dy);
      if (dist <= 0) return;
      final ux = dx / dist;
      final uy = dy / dist;
      double t = 0;
      while (t < dist) {
        final end = math.min(t + dash, dist);
        canvas.drawLine(
          Offset(x1 + ux * t, y1 + uy * t),
          Offset(x1 + ux * end, y1 + uy * end),
          stroke,
        );
        t += dash + gap;
      }
    }

    void node(double cx, double cy, [double r = 1.85]) {
      canvas.drawCircle(Offset(cx, cy), r, hollow);
      canvas.drawCircle(Offset(cx, cy), r, stroke);
    }

    void poly(List<List<double>> pts, {bool close = false, Paint? p}) {
      if (pts.isEmpty) return;
      final path = Path()..moveTo(pts[0][0], pts[0][1]);
      for (int i = 1; i < pts.length; i++) {
        path.lineTo(pts[i][0], pts[i][1]);
      }
      if (close) path.close();
      canvas.drawPath(path, p ?? stroke);
    }

    switch (id) {
      // ── App Brand Logo ─────────────────────────────────────────────
      case 'logo':
        final rect = RRect.fromRectAndRadius(
          const Rect.fromLTWH(2, 2, 24, 24),
          const Radius.circular(7),
        );
        final bg = Paint()
          ..shader = const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFF3B82F6), Color(0xFF1D4ED8)],
          ).createShader(const Rect.fromLTWH(2, 2, 24, 24));
        canvas.drawRRect(rect, bg);
        final wStroke = Paint()
          ..color = Colors.white
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.0
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round;
        poly([
          [7.5, 19.5],
          [11.5, 11.5],
          [16, 16.5],
          [20.5, 8.5],
        ], p: wStroke);
        final dFill = Paint()..color = const Color(0xFF1D4ED8);
        final dStroke = Paint()
          ..color = Colors.white
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.3;
        for (final pt in const [
          [7.5, 19.5, 2.0],
          [11.5, 11.5, 1.9],
          [16.0, 16.5, 1.9],
          [20.5, 8.5, 2.0],
        ]) {
          canvas.drawCircle(Offset(pt[0], pt[1]), pt[2], dFill);
          canvas.drawCircle(Offset(pt[0], pt[1]), pt[2], dStroke);
        }
        break;

      // ── General ────────────────────────────────────────────────────
      case 'cursor':
        // TradingView crosshair cursor
        line(14, 4.5, 14, 11);
        line(14, 17, 14, 23.5);
        line(4.5, 14, 11, 14);
        line(17, 14, 23.5, 14);
        canvas.drawCircle(const Offset(14, 14), 1.4, fill);
        break;

      case 'eraser':
        line(7, 20.5, 21, 20.5);
        poly([
          [6.5, 15.5],
          [13.5, 8.5],
          [19.5, 14.5],
          [14.5, 19.5],
          [9, 19.5],
        ], close: true);
        break;

      // ── Lines ──────────────────────────────────────────────────────
      case 'trend':
        line(6.5, 21.5, 21.5, 6.5);
        node(6.5, 21.5);
        node(21.5, 6.5);
        break;

      case 'ray':
        line(6.5, 21.5, 22.5, 5.5);
        node(6.5, 21.5);
        node(15.5, 12.5);
        break;

      case 'infoline':
        line(6.5, 21.5, 21.5, 6.5);
        node(6.5, 21.5);
        node(21.5, 6.5);
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            const Rect.fromLTWH(13, 16, 10, 6),
            const Radius.circular(1.5),
          ),
          hollow,
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            const Rect.fromLTWH(13, 16, 10, 6),
            const Radius.circular(1.5),
          ),
          stroke,
        );
        break;

      case 'ext':
        line(4.5, 23.5, 23.5, 4.5);
        node(10, 18);
        node(18, 10);
        break;

      case 'trendangle':
        line(6.5, 20.5, 21.5, 7.5);
        dashedLine(6.5, 20.5, 22, 20.5);
        canvas.drawArc(
          Rect.fromCircle(center: const Offset(6.5, 20.5), radius: 7.5),
          -0.72,
          0.72,
          false,
          stroke,
        );
        node(6.5, 20.5);
        node(21.5, 7.5);
        break;

      case 'arrow':
        line(7, 21, 21, 7);
        poly([
          [14.5, 7],
          [21, 7],
          [21, 13.5],
        ]);
        break;

      case 'hline':
        line(4.5, 14, 23.5, 14);
        node(14, 14);
        break;

      case 'hray':
        line(8.5, 14, 23.5, 14);
        node(8.5, 14);
        break;

      case 'vline':
        line(14, 4.5, 14, 23.5);
        node(14, 14);
        break;

      case 'cross':
        line(4.5, 14, 23.5, 14);
        line(14, 4.5, 14, 23.5);
        node(14, 14);
        break;

      // ── Channels ───────────────────────────────────────────────────
      case 'channel':
        line(5.5, 16.5, 20.5, 6.5);
        line(7.5, 21.5, 22.5, 11.5);
        node(5.5, 16.5, 1.7);
        node(20.5, 6.5, 1.7);
        node(15, 16.5, 1.7);
        break;

      case 'flatchannel':
        line(6, 9, 22, 13);
        line(6, 20, 22, 20);
        node(6, 9, 1.7);
        node(22, 13, 1.7);
        node(14, 20, 1.7);
        break;

      case 'disjointchannel':
        line(6, 10, 22, 6);
        line(6, 18, 22, 22);
        node(6, 10, 1.7);
        node(22, 6, 1.7);
        node(14, 20, 1.7);
        break;

      case 'regression':
        line(5, 14, 23, 7);
        line(5, 21, 23, 14);
        dashedLine(5, 17.5, 23, 10.5);
        break;

      // ── Fib & Gann ─────────────────────────────────────────────────
      case 'pitchfork':
        line(6, 22, 21, 7);
        line(10, 8, 20, 18);
        node(6, 22, 1.8);
        node(11.5, 9.5, 1.8);
        node(18.5, 16.5, 1.8);
        break;

      case 'fibo':
        line(5, 7.5, 23.5, 7.5);
        line(5, 12, 23.5, 12);
        line(5, 16.5, 23.5, 16.5);
        line(5, 21, 23.5, 21);
        node(20.2, 7.5, 1.8);
        node(9, 21, 1.8);
        break;

      case 'fibext':
        poly([
          [7, 12.5],
          [20, 6],
          [10, 15],
        ]);
        line(12, 15, 23.5, 15);
        line(6, 19, 23.5, 19);
        line(6, 23, 23.5, 23);
        node(7, 12.5, 1.7);
        node(20, 6, 1.7);
        node(10, 15, 1.7);
        break;

      case 'fibchannel':
        line(6, 18, 21, 8);
        line(6, 22, 21, 12);
        line(6, 13, 21, 4);
        node(6, 18, 1.6);
        node(21, 8, 1.6);
        break;

      case 'fibtime':
        line(6, 5, 6, 23);
        line(11, 5, 11, 23);
        line(15.5, 5, 15.5, 23);
        line(22, 5, 22, 23);
        node(6, 14, 1.6);
        node(11, 14, 1.6);
        break;

      case 'gannbox':
        canvas.drawRect(const Rect.fromLTWH(6, 6, 16, 16), stroke);
        line(6, 14, 22, 14);
        line(14, 6, 14, 22);
        line(6, 22, 22, 6);
        break;

      case 'gannfan':
        line(6, 22, 22, 6);
        line(6, 22, 22, 13);
        line(6, 22, 15, 6);
        line(6, 22, 22, 22);
        node(6, 22, 1.7);
        break;

      // ── Trading ────────────────────────────────────────────────────
      case 'long':
        line(5.5, 7, 22.5, 7);
        line(5.5, 14, 22.5, 14);
        line(5.5, 21, 22.5, 21);
        node(5.5, 7, 1.8);
        node(5.5, 21, 1.8);
        poly([
          [12.5, 10.5],
          [12.5, 16],
          [15.5, 16],
        ]);
        break;

      case 'short':
        line(5.5, 7, 22.5, 7);
        line(5.5, 14, 22.5, 14);
        line(5.5, 21, 22.5, 21);
        node(5.5, 7, 1.8);
        node(5.5, 21, 1.8);
        // Compact 'S'
        final sPath = Path()
          ..moveTo(15.5, 11.2)
          ..cubicTo(15.5, 10.2, 12.5, 10.2, 12.5, 11.4)
          ..cubicTo(12.5, 12.7, 15.5, 12.4, 15.5, 13.8)
          ..cubicTo(15.5, 15.1, 12.5, 15.1, 12.5, 14.0);
        canvas.drawPath(sPath, stroke);
        break;

      case 'forecast':
        final fPath = Path()
          ..moveTo(6, 19)
          ..quadraticBezierTo(18, 19, 21, 7);
        canvas.drawPath(fPath, stroke);
        node(6, 19, 1.8);
        node(21, 7, 1.8);
        break;

      case 'anchoredvwap':
        final vPath = Path()
          ..moveTo(6, 19)
          ..quadraticBezierTo(12, 11, 16, 15)
          ..quadraticBezierTo(19, 18, 22, 8);
        canvas.drawPath(vPath, stroke);
        node(6, 19, 1.8);
        break;

      case 'frvp':
        line(6, 5, 6, 23);
        canvas.drawRect(const Rect.fromLTWH(7, 7, 8, 2.5), stroke);
        canvas.drawRect(const Rect.fromLTWH(7, 11, 14, 2.5), stroke);
        canvas.drawRect(const Rect.fromLTWH(7, 15, 10, 2.5), stroke);
        canvas.drawRect(const Rect.fromLTWH(7, 19, 6, 2.5), stroke);
        break;

      case 'anchoredvp':
        line(6, 5, 6, 23);
        node(6, 14, 1.9);
        canvas.drawRect(const Rect.fromLTWH(14, 7, 8, 2.5), stroke);
        canvas.drawRect(const Rect.fromLTWH(10, 11, 12, 2.5), stroke);
        canvas.drawRect(const Rect.fromLTWH(13, 15, 9, 2.5), stroke);
        break;

      case 'barspattern':
        line(8, 11, 8, 21);
        line(8, 14, 11, 14);
        line(14, 7, 14, 18);
        line(14, 11, 17, 11);
        line(20, 10, 20, 21);
        line(20, 15, 23, 15);
        break;

      case 'measure':
        line(14, 5, 14, 23);
        poly([
          [10.5, 8.5],
          [14, 5],
          [17.5, 8.5],
        ]);
        poly([
          [10.5, 19.5],
          [14, 23],
          [17.5, 19.5],
        ]);
        break;

      case 'daterange':
        line(5, 14, 23, 14);
        poly([
          [8.5, 10.5],
          [5, 14],
          [8.5, 17.5],
        ]);
        poly([
          [19.5, 10.5],
          [23, 14],
          [19.5, 17.5],
        ]);
        break;

      case 'datepricerange':
        canvas.drawRect(const Rect.fromLTWH(6, 6, 16, 16), stroke);
        line(6, 22, 22, 6);
        break;

      // ── Shapes ─────────────────────────────────────────────────────
      case 'box':
        canvas.drawRect(const Rect.fromLTWH(6.5, 8, 15, 12), stroke);
        node(6.5, 8, 1.8);
        node(21.5, 20, 1.8);
        break;

      case 'circle':
        canvas.drawCircle(const Offset(14, 14), 7.5, stroke);
        node(14, 14, 1.8);
        node(21.5, 14, 1.8);
        break;

      case 'ellipse':
        canvas.drawOval(const Rect.fromLTWH(5, 8.5, 18, 11), stroke);
        node(5, 14, 1.8);
        node(23, 14, 1.8);
        break;

      case 'triangle':
        poly([
          [14, 6],
          [22, 21],
          [6, 21],
        ], close: true);
        node(14, 6, 1.8);
        node(22, 21, 1.8);
        node(6, 21, 1.8);
        break;

      case 'arc':
        final arcPath = Path()
          ..moveTo(6, 20)
          ..quadraticBezierTo(6, 6, 20, 6);
        canvas.drawPath(arcPath, stroke);
        dashedLine(6, 20, 20, 6);
        node(6, 20, 1.8);
        node(20, 6, 1.8);
        break;

      case 'curve':
        final cPath = Path()
          ..moveTo(6, 21)
          ..quadraticBezierTo(9, 8, 22, 7);
        canvas.drawPath(cPath, stroke);
        node(6, 21, 1.8);
        node(10, 10, 1.8);
        node(22, 7, 1.8);
        break;

      case 'path':
        poly([
          [6, 20],
          [11, 10],
          [17, 16],
          [22, 7],
        ]);
        poly([
          [18, 7],
          [22, 7],
          [22, 11],
        ]);
        node(6, 20, 1.7);
        node(11, 10, 1.7);
        node(17, 16, 1.7);
        break;

      case 'brush':
        final bPath = Path()
          ..moveTo(19, 5)
          ..lineTo(23, 9)
          ..lineTo(13.5, 18.5)
          ..quadraticBezierTo(10.5, 20.5, 7.5, 19.5)
          ..quadraticBezierTo(8.5, 16.5, 10.5, 14.5)
          ..close();
        canvas.drawPath(bPath, stroke);
        break;

      case 'highlighter':
        poly([
          [16, 5],
          [23, 12],
          [14, 21],
          [7, 21],
          [7, 14],
        ], close: true);
        line(5, 23, 23, 23);
        break;

      // ── Annotation ─────────────────────────────────────────────────
      case 'text':
        line(8, 7, 20, 7);
        line(14, 7, 14, 21);
        line(10.5, 21, 17.5, 21);
        break;

      case 'textnote':
        line(8, 19, 14, 13);
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            const Rect.fromLTWH(13, 6.5, 10.5, 8),
            const Radius.circular(2),
          ),
          stroke,
        );
        node(6.5, 20.5, 1.9);
        break;

      case 'pricenote':
        line(8, 19, 14, 13);
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            const Rect.fromLTWH(13, 7, 10, 7),
            const Radius.circular(2),
          ),
          stroke,
        );
        line(15.5, 10.5, 20.5, 10.5);
        node(6.5, 20.5, 1.9);
        break;

      case 'note':
        final nPath = Path()
          ..moveTo(14, 23)
          ..cubicTo(14, 23, 8.5, 17.4, 8.5, 13)
          ..arcToPoint(
            const Offset(19.5, 13),
            radius: const Radius.circular(5.5),
          )
          ..cubicTo(19.5, 17.4, 14, 23, 14, 23)
          ..close();
        canvas.drawPath(nPath, stroke);
        canvas.drawCircle(const Offset(14, 13), 2, stroke);
        break;

      case 'callout':
        poly([
          [5.5, 6.5],
          [22.5, 6.5],
          [22.5, 17.5],
          [11.5, 17.5],
          [7.5, 21.5],
          [7.5, 17.5],
          [5.5, 17.5],
        ], close: true);
        break;

      case 'comment':
        canvas.drawRRect(
          RRect.fromRectAndCorners(
            const Rect.fromLTWH(6, 6, 16, 13.5),
            topLeft: const Radius.circular(6),
            topRight: const Radius.circular(6),
            bottomRight: const Radius.circular(6),
            bottomLeft: Radius.zero,
          ),
          stroke,
        );
        break;

      case 'pricelabel':
        poly([
          [5.5, 14],
          [11, 8.5],
          [22.5, 8.5],
          [22.5, 19.5],
          [11, 19.5],
        ], close: true);
        canvas.drawCircle(const Offset(11, 14), 1.5, stroke);
        break;

      case 'signpost':
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            const Rect.fromLTWH(6.5, 6.5, 15, 8.5),
            const Radius.circular(2),
          ),
          stroke,
        );
        line(14, 15, 14, 23);
        break;

      case 'flag':
        line(8.5, 6.5, 8.5, 22.5);
        poly([
          [8.5, 7.5],
          [19.5, 7.5],
          [17, 11],
          [19.5, 14.5],
          [8.5, 14.5],
        ]);
        break;

      case 'table':
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            const Rect.fromLTWH(5.5, 6.5, 17, 15),
            const Radius.circular(1.5),
          ),
          stroke,
        );
        line(5.5, 11.5, 22.5, 11.5);
        line(5.5, 16.5, 22.5, 16.5);
        line(11.5, 6.5, 11.5, 21.5);
        line(17, 6.5, 17, 21.5);
        break;

      case 'arrowup':
        line(14, 22, 14, 6);
        poly([
          [8.5, 11.5],
          [14, 6],
          [19.5, 11.5],
        ]);
        break;

      case 'arrowdown':
        line(14, 6, 14, 22);
        poly([
          [8.5, 16.5],
          [14, 22],
          [19.5, 16.5],
        ]);
        break;

      // ── Patterns ───────────────────────────────────────────────────
      case 'xabcd':
        poly([
          [5, 19],
          [9.5, 8],
          [14.5, 17],
          [19.5, 6],
          [23.5, 15],
        ]);
        node(5, 19, 1.5);
        node(9.5, 8, 1.5);
        node(14.5, 17, 1.5);
        node(19.5, 6, 1.5);
        break;

      case 'cypher':
        poly([
          [5, 19],
          [9.5, 8],
          [14.5, 17],
          [19.5, 5],
          [23.5, 14],
        ]);
        node(9.5, 8, 1.5);
        node(19.5, 5, 1.5);
        break;

      case 'abcd':
        poly([
          [6, 19],
          [11, 8],
          [16, 17],
          [22, 6],
        ]);
        node(6, 19, 1.6);
        node(11, 8, 1.6);
        node(16, 17, 1.6);
        node(22, 6, 1.6);
        break;

      case 'headshoulders':
        poly([
          [5, 20],
          [8.5, 12],
          [11, 17],
          [14, 7],
          [17, 17],
          [19.5, 12],
          [23, 20],
        ]);
        dashedLine(7, 17.5, 21, 17.5);
        break;

      case 'elliott12345':
        poly([
          [5, 20],
          [9.5, 12],
          [12.5, 16],
          [17, 7],
          [19.5, 12],
          [23, 6],
        ]);
        node(9.5, 12, 1.4);
        node(17, 7, 1.4);
        node(23, 6, 1.4);
        break;

      // ── TradingView Toolbar Chrome Icons ───────────────────────────
      case 'magnet':
        // Horseshoe magnet matching TradingView
        final mOuter = Path()
          ..moveTo(7.5, 6.5)
          ..lineTo(7.5, 14.5)
          ..arcToPoint(
            const Offset(20.5, 14.5),
            radius: const Radius.circular(6.5),
            clockwise: false,
          )
          ..lineTo(20.5, 6.5)
          ..lineTo(17, 6.5)
          ..lineTo(17, 14.5)
          ..arcToPoint(
            const Offset(11, 14.5),
            radius: const Radius.circular(3.0),
            clockwise: true,
          )
          ..lineTo(11, 6.5)
          ..close();
        canvas.drawPath(mOuter, stroke);
        line(7.5, 10.5, 11, 10.5);
        line(17, 10.5, 20.5, 10.5);
        break;

      case 'stay':
        // Stay in drawing mode: pencil + mini lock dot
        poly([
          [17, 6.5],
          [21.5, 11],
          [11, 21.5],
          [6.5, 21.5],
          [6.5, 17],
        ], close: true);
        canvas.drawCircle(const Offset(20, 20), 2.4, stroke);
        break;

      case 'lock':
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            const Rect.fromLTWH(7, 13, 14, 9),
            const Radius.circular(1.8),
          ),
          stroke,
        );
        final shackle = Path()
          ..moveTo(10, 13)
          ..lineTo(10, 9.5)
          ..arcToPoint(
            const Offset(18, 9.5),
            radius: const Radius.circular(4),
          )
          ..lineTo(18, 13);
        canvas.drawPath(shackle, stroke);
        break;

      case 'unlock':
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            const Rect.fromLTWH(7, 13, 14, 9),
            const Radius.circular(1.8),
          ),
          stroke,
        );
        final openShackle = Path()
          ..moveTo(10, 13)
          ..lineTo(10, 9.5)
          ..arcToPoint(
            const Offset(17.5, 8.2),
            radius: const Radius.circular(4),
          );
        canvas.drawPath(openShackle, stroke);
        break;

      case 'eye':
        final eye = Path()
          ..moveTo(4.5, 14)
          ..quadraticBezierTo(14, 5.5, 23.5, 14)
          ..quadraticBezierTo(14, 22.5, 4.5, 14)
          ..close();
        canvas.drawPath(eye, stroke);
        canvas.drawCircle(const Offset(14, 14), 3, stroke);
        break;

      case 'eyeOff':
        final eye2 = Path()
          ..moveTo(4.5, 14)
          ..quadraticBezierTo(14, 5.5, 23.5, 14)
          ..quadraticBezierTo(14, 22.5, 4.5, 14)
          ..close();
        canvas.drawPath(eye2, stroke);
        line(6, 6, 22, 22);
        break;

      case 'undo':
        poly([
          [10.5, 11.5],
          [6.5, 11.5],
          [6.5, 7.5],
        ]);
        final uArc = Path()
          ..moveTo(7, 11.5)
          ..arcToPoint(
            const Offset(14, 21.5),
            radius: const Radius.circular(7.5),
            largeArc: true,
            clockwise: true,
          );
        canvas.drawPath(uArc, stroke);
        break;

      case 'redo':
        poly([
          [17.5, 11.5],
          [21.5, 11.5],
          [21.5, 7.5],
        ]);
        final rArc = Path()
          ..moveTo(21, 11.5)
          ..arcToPoint(
            const Offset(14, 21.5),
            radius: const Radius.circular(7.5),
            largeArc: true,
            clockwise: false,
          );
        canvas.drawPath(rArc, stroke);
        break;

      case 'trash':
        line(6, 8.5, 22, 8.5);
        poly([
          [10.5, 8.5],
          [10.5, 5.5],
          [17.5, 5.5],
          [17.5, 8.5],
        ]);
        poly([
          [8, 8.5],
          [9.2, 22],
          [18.8, 22],
          [20, 8.5],
        ]);
        break;

      case 'replay':
        poly([
          [13, 20.5],
          [5.5, 14],
          [13, 7.5],
        ], close: true);
        poly([
          [22.5, 20.5],
          [15, 14],
          [22.5, 7.5],
        ], close: true);
        break;

      case 'settings':
        poly([
          [14, 4.5],
          [22, 9],
          [22, 19],
          [14, 23.5],
          [6, 19],
          [6, 9],
        ], close: true);
        canvas.drawCircle(const Offset(14, 14), 3.1, stroke);
        break;

      case 'clone':
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            const Rect.fromLTWH(9.5, 9.5, 12, 12),
            const Radius.circular(1.8),
          ),
          stroke,
        );
        final cBack = Path()
          ..moveTo(7.5, 19)
          ..lineTo(6.5, 19)
          ..quadraticBezierTo(5, 19, 5, 17.5)
          ..lineTo(5, 6.5)
          ..quadraticBezierTo(5, 5, 6.5, 5)
          ..lineTo(17.5, 5)
          ..quadraticBezierTo(19, 5, 19, 6.5)
          ..lineTo(19, 7.5);
        canvas.drawPath(cBack, stroke);
        break;

      case 'more':
        canvas.drawCircle(const Offset(8, 14), 1.6, fill);
        canvas.drawCircle(const Offset(14, 14), 1.6, fill);
        canvas.drawCircle(const Offset(20, 14), 1.6, fill);
        break;

      case 'close':
        line(8, 8, 20, 20);
        line(20, 8, 8, 20);
        break;

      default:
        canvas.drawCircle(const Offset(14, 14), 5.5, stroke);
        break;
    }

    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _TvIconPainter oldDelegate) {
    return oldDelegate.id != id ||
        oldDelegate.color != color ||
        oldDelegate.hollowFillColor != hollowFillColor ||
        oldDelegate.strokeWidth != strokeWidth;
  }
}
