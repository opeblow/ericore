# Image security

This image is for isolated evaluation of the local foundation. It does not make the app production-ready. Before publishing: pin the base image by digest, add an SBOM and vulnerability scan, enforce read-only root filesystem, drop all Linux capabilities, define CPU/memory limits, use an HTTPS reverse proxy with Secure cookies, and provision secrets through a secret manager.
