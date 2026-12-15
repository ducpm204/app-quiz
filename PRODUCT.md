# Ghim HSK

## Platform

Existing Expo / React Native application for Android and iOS, with a web build. Uses Expo Router, the existing Manrope fonts and Ming / Lan companion assets. Interface languages: Vietnamese, English and Simplified Chinese.

## Product

Chinese practice application with authenticated quizzes and HSK-oriented learning content. The conversation extension lets a learner browse HSK 1–3 lessons, read Chinese with pinyin and Vietnamese meaning, listen sentence by sentence, repeat with a local recording, or choose an A/B role.

## Constraints

Conversation content and audio URLs come from the Laravel API. Existing seeded conversations are drafts available for local preview; production serves published lessons only. Missing audio must be explicit and must not prevent reading. Recording permission is requested on demand. No pronunciation scoring or cloud upload is implemented for learner recordings.

Progress is stored on the device under the signed-in account ID, not synchronized between devices. Existing quiz features and visual identity are preserved.
