
---

### D:\github\binance-monitor\docs\DEPLOYMENT.md

```markdown
# 部署文档

## 一、本地部署

### Windows

```bash
cd D:\github\binance-monitor
npm install
npm start

Linux / macOS
bash
cd /path/to/binance-monitor
npm install
npm start
二、服务器部署
1. 使用 PM2（推荐）
PM2 可以守护进程、自动重启、管理日志。

bash
# 安装 PM2
npm install -g pm2

# 启动
pm2 start server/index.js --name qos-monitor

# 查看状态
pm2 status

# 查看日志
pm2 logs qos-monitor

# 开机自启
pm2 startup
pm2 save
2. 使用 systemd（Linux）
创建 /etc/systemd/system/qos-monitor.service：

ini
[Unit]
Description=QOS Monitor
After=network.target

[Service]
Type=simple
User=your-user
WorkingDirectory=/path/to/binance-monitor
ExecStart=/usr/bin/node server/index.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
启用：

bash
sudo systemctl daemon-reload
sudo systemctl enable qos-monitor
sudo systemctl start qos-monitor
sudo systemctl status qos-monitor
3. 使用 Docker
创建 Dockerfile：

dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 3000

CMD ["node", "server/index.js"]
构建和运行：

bash
docker build -t qos-monitor .
docker run -d -p 3000:3000 --name qos-monitor qos-monitor
三、Nginx 反向代理（可选）
如果需要通过域名访问，或配置 HTTPS，可以用 Nginx 反代：

nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
关键点：WebSocket 需要 Upgrade 和 Connection 头，否则连接会失败。


四、环境变量配置（推荐）
不要把 Key 硬编码在代码里。推荐用环境变量：

修改 server/config.js：

javascript
QOS: {
  API_KEY: process.env.QOS_API_KEY || '默认值',
  // ...
}
启动时传入：

bash
# Linux/macOS
QOS_API_KEY=your_key npm start

# Windows
set QOS_API_KEY=your_key && npm start
PM2 配置：

bash
pm2 start server/index.js --name qos-monitor --env QOS_API_KEY=your_key
五、安全建议
不要提交 Key 到 Git：把 config.js 加入 .gitignore，或改用环境变量

限制访问：如果部署在公网，加 Nginx 基础认证或 IP 白名单

HTTPS：用 Let's Encrypt 免费证书

防火墙：只开放必要端口

六、监控和日志
日志轮转（PM2）
bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
健康检查
可以加一个简单的健康检查接口：

javascript
// 在 http-server.js 中
if (req.url === '/health') {
  res.writeHead(200);
  res.end('OK');
  return;
}