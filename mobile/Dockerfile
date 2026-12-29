# Everything needed to build the Android app: Node (Capacitor), JDK 21, Android SDK.
FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl unzip git && rm -rf /var/lib/apt/lists/*
COPY --from=eclipse-temurin:21-jdk /opt/java/openjdk /opt/java/openjdk
ENV JAVA_HOME=/opt/java/openjdk ANDROID_HOME=/opt/android-sdk
ENV PATH=$PATH:/opt/java/openjdk/bin:/opt/android-sdk/cmdline-tools/latest/bin:/opt/android-sdk/platform-tools
RUN mkdir -p $ANDROID_HOME/cmdline-tools \
 && curl -fsSL -o /tmp/t.zip https://dl.google.com/android/repository/commandlinetools-linux-14742923_latest.zip \
 && unzip -q /tmp/t.zip -d $ANDROID_HOME/cmdline-tools && mv $ANDROID_HOME/cmdline-tools/cmdline-tools $ANDROID_HOME/cmdline-tools/latest && rm /tmp/t.zip \
 && (yes | sdkmanager --licenses >/dev/null || true) \
 && sdkmanager "platform-tools" "platforms;android-37.0" "build-tools;37.0.0" \
 && chmod -R a+rwX $ANDROID_HOME
# Caches live in volumes mounted here; they must belong to the build user
RUN mkdir -p /home/node/.gradle /home/node/.android /home/node/.npm && chown -R node:node /home/node
USER node
WORKDIR /repo/mobile
