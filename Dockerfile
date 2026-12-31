FROM node:22-slim
RUN apt-get update && apt-get install -y ffmpeg python3-pip
RUN pip3 install --break-system-packages "yt-dlp[default]"
WORKDIR /app
COPY . .
RUN npm install --omit=dev
CMD ["node", "server.js"]
