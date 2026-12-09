FROM node:22.23.5-bookworm-slim

ARG TARGETARCH
ENV WASI_SDK_PATH=/opt/wasi-sdk
RUN set -eux; \
    case "$TARGETARCH" in amd64) sdk_arch=x86_64 ;; arm64) sdk_arch=arm64 ;; *) exit 1 ;; esac; \
    apt-get update; \
    apt-get install -y --no-install-recommends ca-certificates curl; \
    rm -rf /var/lib/apt/lists/*; \
    curl -fLsS --retry 3 -o /tmp/wasi-sdk.tar.gz \
      "https://github.com/WebAssembly/wasi-sdk/releases/download/wasi-sdk-25/wasi-sdk-25.0-${sdk_arch}-linux.tar.gz"; \
    mkdir -p "$WASI_SDK_PATH"; \
    tar -xzf /tmp/wasi-sdk.tar.gz --strip-components=1 -C "$WASI_SDK_PATH"; \
    rm /tmp/wasi-sdk.tar.gz

WORKDIR /app
COPY game.s /app/game.s
COPY runner.mjs /opt/breakout/runner.mjs
COPY --chmod=755 breakout-check /usr/local/bin/breakout-check
COPY --chmod=755 breakout-try /usr/local/bin/breakout-try
RUN node /opt/breakout/runner.mjs prepare /app/game.s /opt/breakout/suites
