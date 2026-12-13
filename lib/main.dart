import 'package:flutter/material.dart';

import 'chart_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const NoLineLimitApp());
}

class NoLineLimitApp extends StatelessWidget {
  const NoLineLimitApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'NoLineLimit',
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark().copyWith(
        scaffoldBackgroundColor: const Color(0xFF131722),
        colorScheme: const ColorScheme.dark(
          primary: Color(0xFF2962FF),
          surface: Color(0xFF1E222D),
        ),
      ),
      home: const ChartScreen(),
    );
  }
}
