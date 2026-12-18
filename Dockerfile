FROM node:24.11.0-bookworm-slim@sha256:76d0ed0ed93bed4f4376211e9d8fddac4d8b3fbdb54cc45955696001a3c91152
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY --chown=node:node contratos ./contratos
COPY --chown=node:node laboratorio ./laboratorio
RUN mkdir datos
EXPOSE 8100 8200
ENV CRM_HOST=0.0.0.0
CMD ["npm", "start"]
