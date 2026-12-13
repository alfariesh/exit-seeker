# Android toolchain environment for this project.
# Usage: source scripts/env.sh   (before any Android build)
# The Mac does not export these globally, and Gradle/Expo need them to find the SDK and JDK 17.

export ANDROID_HOME="$HOME/Library/Android/sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export JAVA_HOME="$(/usr/libexec/java_home -v 17)"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$JAVA_HOME/bin:$PATH"

# Physical test phone (Redmi 10C). Never an emulator.
export ANDROID_SERIAL="${ANDROID_SERIAL:-ee0761e9}"
