FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive

# Configure reliable apt retries
RUN printf "%s\n" "Acquire::Retries \"5\";" "Acquire::http::Timeout \"30\";" "Acquire::https::Timeout \"30\";" > /etc/apt/apt.conf.d/80codexo-network

# Install compilation & execution toolchains
RUN apt-get update && apt-get install -y --no-install-recommends \
    time \
    g++ \
    gcc \
    openjdk-21-jdk-headless \
    python3 \
    nodejs \
    ca-certificates \
    tini \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Remove default ubuntu user (UID 1000) and create sandboxuser with UID 1000
RUN userdel -r ubuntu 2>/dev/null || true && \
    useradd -u 1000 -m -s /bin/bash sandboxuser

# Create submission directory with sticky world-writable permissions
RUN mkdir -p /codexo_submissions && chmod 1777 /codexo_submissions
WORKDIR /codexo_submissions

USER sandboxuser

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["sleep", "infinity"]
