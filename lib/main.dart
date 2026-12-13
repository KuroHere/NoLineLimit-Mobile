import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'chart_screen.dart';
import 'ui/tv_icons.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
      systemNavigationBarColor: TvColors.bgBase,
      systemNavigationBarIconBrightness: Brightness.light,
    ),
  );
  runApp(const NoLineLimitApp());
}

class NoLineLimitApp extends StatelessWidget {
  const NoLineLimitApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'NoLineLimit',
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark(useMaterial3: true).copyWith(
        scaffoldBackgroundColor: TvColors.bgBase,
        colorScheme: const ColorScheme.dark(
          primary: TvColors.accent,
          secondary: TvColors.accentLight,
          surface: TvColors.surface,
          error: TvColors.danger,
        ),
        snackBarTheme: SnackBarThemeData(
          backgroundColor: TvColors.surfaceElevated,
          contentTextStyle: const TextStyle(
            color: TvColors.textPrimary,
            fontSize: 13,
            fontWeight: FontWeight.w500,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: const BorderSide(color: TvColors.border),
          ),
          behavior: SnackBarBehavior.floating,
        ),
      ),
      home: const ChartScreen(),
    );
  }
}
