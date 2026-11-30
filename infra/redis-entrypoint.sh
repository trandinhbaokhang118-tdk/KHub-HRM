#!/bin/sh
set -eu
# The ACL file contains a password hash only, and lives in ephemeral tmpfs.
if [ "${#REDIS_PASSWORD}" -lt 32 ]; then
  echo 'Redis requires a password of at least 32 characters' >&2
  exit 1
fi
umask 077
password_hash=$(printf '%s' "$REDIS_PASSWORD" | sha256sum | cut -d ' ' -f 1)
printf 'user default off\nuser app on #%s ~khub:* -@all +ping +get +set +ttl +eval +time +zremrangebyscore +zcard +zrange +zadd +pexpire +client|setinfo\n' "$password_hash" > /tmp/users.acl
unset REDIS_PASSWORD password_hash
exec redis-server /etc/redis/redis.conf --aclfile /tmp/users.acl
