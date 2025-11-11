# Web Design: Theme – "Cybersecurity: Undercurrents in Motion”

## Technologies

* HTML5 (Canvas for rendering)
* CSS3 (Styling and animations)
* JavaScript (Core logic, interactions, and data visualization)

## Process

* ​**Phase 1: Global Pulse**​: 网络正常运行，蓝色流量代表常规数据。用户可以点击城市查看详细信息并激活防御。
* ​**Phase 2: Red Infiltration**​: 通过模拟终端命令 (`./start.sh`) 手动触发。红色流量代表网络攻击出现，目标是各个城市。
  The attack can be triggered manually by running the terminal command `./start.sh`. Red traffic means a cyber attack is happening, targeting different cities.
  Run the command `./start.sh` to trigger manually. Red traffic shows a cyber attack targeting multiple cities.
* ​**Phase 3: Blue Counterattack**​: 只有在第二阶段激活后，才能通过模拟终端命令 (`./def.sh`) 手动触发。防御节点被激活，拦截部分红色攻击，产生爆炸和粒子效果。此阶段在30秒后自动过渡到第四阶段。
  Run the command `./def.sh` to trigger manually. Defense nodes are activated to block the attack. After 30 seconds, it moves to the next stage automatically.
* ​**Phase 4: New Order & Warning**​: 在第三阶段后自动激活。正常流量和防御活动都频繁，表明处于高度戒备和持续防御状态。

## Interactive Elements

* ​**城市详情**​: 点击城市会放大并显示一个详细面板，包含人口、时区、威胁级别、防御状态和网络连接。用户可以从该面板激活城市特定的防御。
* ​**模拟终端**​: 一个可拖拽、可调整大小的终端窗口，允许用户通过输入命令（如 `./start.sh` 启动攻击，`./def.sh` 激活防御）与模拟进行交互。
* ​**事件日志**​: 动态日志显示实时事件，如攻击启动、防御激活和攻击成功/失败。它包括按城市过滤事件的搜索功能和全屏历史视图。
* ​**性能控制**​: 用户可以在“高”、“低”和“自动”质量模式之间切换，以调整网络流量和粒子数量，优化性能。
* ​**地图导航**​: 鼠标滚轮滚动允许放大和缩小全球地图。点击城市会将视图聚焦到该城市，点击空白区域会重置视图。##

## 最终效果

![效果图1](img/01.png)

![效果图2](img/02.png)

![效果图3](img/3.png)


## 方法1：使用 Python 启动本地服务器（推荐）

如果你的系统安装了 Python：

**Python 3：**

```bash
python -m http.server 8000
```

**Python 2：**

```bash
python -m SimpleHTTPServer 8000
```

然后在浏览器中访问：`http://localhost:8000/03.html`

## 方法2：使用 Node.js 的 http-server

如果你安装了 Node.js：

```bash
# 首先全局安装 http-server（如果还没安装）
npm install -g http-server

# 然后运行
http-server -p 8000
```

然后在浏览器中访问：`http://localhost:8000/03.html`

