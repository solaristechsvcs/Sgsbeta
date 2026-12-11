#!/bin/sh
set -eu
node setup.js
npm install --omit=dev
exec node server.js
