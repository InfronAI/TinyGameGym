FROM node:22.23.5-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb
WORKDIR /tests
ENV TINYGYM_VERIFIER_CONTAINER=1
RUN mkdir -p /app && chmod 700 /tests
COPY check.mjs cases.json /tests/
COPY --chmod=755 test.sh /tests/test.sh
