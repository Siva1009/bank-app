FROM nginx:1.27-alpine

COPY src/main/resources/static/ /usr/share/nginx/html/

# Do not expose development test pages.
RUN rm -f /usr/share/nginx/html/test-*.html

COPY web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://127.0.0.1/ || exit 1
