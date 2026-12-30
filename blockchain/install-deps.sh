#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
if [ ! -f lib/forge-std/src/Test.sol ]; then
    forge install foundry-rs/forge-std@v1.9.7 --no-git
fi
if [ ! -f lib/openzeppelin-contracts/contracts/access/AccessControl.sol ]; then
    forge install OpenZeppelin/openzeppelin-contracts@v5.2.0 --no-git --shallow
fi
