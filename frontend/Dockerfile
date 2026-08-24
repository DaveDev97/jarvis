# JARVIS frontend - container Vite dev server (accessibile dall'host via browser)
FROM node:20-slim

WORKDIR /app

COPY package.json ./
RUN npm install

COPY . .

EXPOSE 5173
# --host per esporre il dev server fuori dal container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
