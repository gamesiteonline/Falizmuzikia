import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:faliz_music/core/theme/liquid_glass_theme.dart';
import 'package:faliz_music/presentation/screens/home_screen.dart';
import 'package:faliz_music/presentation/screens/playlists_screen.dart';
import 'package:faliz_music/presentation/screens/settings_screen.dart';

void main() {
  testWidgets('HomeScreen displays FALIZ MUSIC branding and greeting', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: LiquidGlassTheme.build(FalizAccent.violet),
          home: HomeScreen(onSwitchTab: (_, {favoritesOnly = false}) {}),
        ),
      ),
    );
    await tester.pump();
    expect(find.text('FALIZ MUSIC'), findsOneWidget);
    expect(find.textContaining('Hello,'), findsOneWidget);
  });

  testWidgets('PlaylistsScreen displays Favorites card and Create Playlist card', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: LiquidGlassTheme.build(FalizAccent.violet),
          home: const PlaylistsScreen(),
        ),
      ),
    );
    await tester.pump();
    expect(find.text('Playlists'), findsOneWidget);
    expect(find.text('Favorites'), findsOneWidget);
    expect(find.text('Create Playlist'), findsOneWidget);
  });

  testWidgets('SettingsScreen displays About FALIZ MUSIC and developer attribution', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: LiquidGlassTheme.build(FalizAccent.violet),
          home: const SettingsScreen(),
        ),
      ),
    );
    await tester.pump();
    expect(find.text('Settings'), findsOneWidget);
    await tester.scrollUntilVisible(find.text('About FALIZ MUSIC'), 200);
    expect(find.text('About FALIZ MUSIC'), findsOneWidget);
    expect(find.textContaining('Fahad Mohamed'), findsOneWidget);
  });
}
