FROM node:22.23.5-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb

ARG TARGETARCH
ENV WASI_SDK_PATH=/opt/wasi-sdk
RUN set -eux; \
    case "$TARGETARCH" in \
      amd64) sdk_arch=x86_64; sdk_sha=52640dde13599bf127a95499e61d6d640256119456d1af8897ab6725bcf3d89c ;; \
      arm64) sdk_arch=arm64; sdk_sha=47fccad8b2498f2239e05e1115c3ffc652bf37e7de2f88fb64b2d663c976ce2d ;; \
      *) exit 1 ;; \
    esac; \
    apt-get update; \
    apt-get install -y --no-install-recommends ca-certificates curl; \
    rm -rf /var/lib/apt/lists/*; \
    curl -fLsS --retry 3 -o /tmp/wasi-sdk.tar.gz \
      "https://github.com/WebAssembly/wasi-sdk/releases/download/wasi-sdk-25/wasi-sdk-25.0-$sdk_arch-linux.tar.gz"; \
    printf '%s  %s\n' "$sdk_sha" /tmp/wasi-sdk.tar.gz | sha256sum -c -; \
    mkdir -p "$WASI_SDK_PATH"; \
    tar -xzf /tmp/wasi-sdk.tar.gz --strip-components=1 -C "$WASI_SDK_PATH"; \
    rm /tmp/wasi-sdk.tar.gz

WORKDIR /app
RUN useradd --create-home --uid 10001 agent && chown agent:agent /app
COPY --chown=agent:agent game.s /app/game.s
COPY runner.mjs /opt/breakout/runner.mjs
COPY --chmod=755 breakout-check /usr/local/bin/breakout-check
COPY --chmod=755 breakout-try /usr/local/bin/breakout-try
RUN node /opt/breakout/runner.mjs prepare /app/game.s /opt/breakout/suites
