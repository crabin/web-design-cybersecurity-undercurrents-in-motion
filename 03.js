const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// ========== 地图缩放相关变量 ==========
let targetScale = 1.0;   // 目标缩放比例
let currentScale = 1.0;  // 当前缩放比例（用于平滑过渡）
let minScale = 0.7;      // 最小缩放
let maxScale = 3.0;      // 最大缩放（增加以支持城市放大）

// ========== 地图平移相关变量 ==========
let targetOffsetX = 0;   // 目标X偏移
let targetOffsetY = 0;   // 目标Y偏移
let currentOffsetX = 0;  // 当前X偏移
let currentOffsetY = 0;  // 当前Y偏移

// ========== 城市放大相关变量 ==========
let focusedCity = null;  // 当前聚焦的城市
let isZoomedIn = false;  // 是否处于放大状态
let cityDetailPanel = null; // 城市详情面板
let zoomTransitionSpeed = 0.08; // 缩放过渡速度

// ========== 城市点击检测函数 ==========
function getCityAtPosition(x, y) {
    const clickRadius = 25; // 点击检测半径
    
    for (const cityKey in cities) {
        const pos = getCityPosition(cityKey);
        // 应用当前的缩放和偏移变换
        const transformedX = pos.x * currentScale + currentOffsetX;
        const transformedY = pos.y * currentScale + currentOffsetY;
        
        const distance = Math.sqrt(
            Math.pow(x - transformedX, 2) + 
            Math.pow(y - transformedY, 2)
        );
        
        if (distance <= clickRadius * currentScale) {
            return { key: cityKey, ...cities[cityKey], pos: pos };
        }
    }
    return null;
}

// ========== 城市聚焦函数 ==========
function focusOnCity(cityKey) {
    const city = cities[cityKey];
    if (!city) return;
    
    focusedCity = cityKey;
    isZoomedIn = true;
    
    // 设置目标缩放级别
    targetScale = 2.8;
    
    // 计算目标偏移，使城市居中
    const cityPos = getCityPosition(cityKey);
    // 计算偏移量：屏幕中心减去城市在缩放后的位置
    targetOffsetX = canvas.width / 2 - cityPos.x * targetScale;
    targetOffsetY = canvas.height / 2 - cityPos.y * targetScale;
    
    // 显示城市详情面板
    showCityDetails(city);
    
    // 记录聚焦事件
    pushEventLog(`<li class="city-focus">🔍 <b>Focusing on: ${city.name}</b> <span>Zooming In</span></li>`);
}

// ========== 显示城市详情面板 ==========
function showCityDetails(city) {
    // 移除现有的详情面板
    hideCityDetails();
    
    // 创建城市详情面板
    const detailPanel = document.createElement('div');
    detailPanel.id = 'city-detail-panel';
    detailPanel.className = 'city-detail-panel';
    
    // 根据威胁等级设置颜色
    const threatColors = {
        'Low': '#32ff64',
        'Medium': '#ffaa32',
        'High': '#ff6432',
        'Critical': '#ff3232'
    };
    
    const defenseColors = {
        'Basic': '#666',
        'Developing': '#ff9932',
        'Active': '#32ff64',
        'Advanced': '#32a6ff',
        'Fortified': '#9932ff'
    };
    
    detailPanel.innerHTML = `
        <div class="city-detail-header">
            <h2>${city.name}</h2>
            <span class="city-country">${city.country}</span>
            <button class="close-detail-btn" onclick="resetView()">×</button>
        </div>
        <div class="city-detail-content">
            <div class="city-stats">
                <div class="stat-item">
                    <span class="stat-label">Population:</span>
                    <span class="stat-value">${city.population}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Timezone:</span>
                    <span class="stat-value">${city.timezone}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Threat Level:</span>
                    <span class="stat-value threat-level" style="color: ${threatColors[city.threatLevel]}">${city.threatLevel}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Defense Status:</span>
                    <span class="stat-value defense-status" style="color: ${defenseColors[city.defenseStatus]}">${city.defenseStatus}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Network Connections:</span>
                    <span class="stat-value">${city.connections}</span>
                </div>
            </div>
            <div class="city-description">
                <p>${city.description}</p>
            </div>
            <div class="city-actions">
                <button class="action-btn defense-btn" onclick="activateCityDefense('${city.name}')">
                    🛡️ Activate Defense
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(detailPanel);
    cityDetailPanel = detailPanel;
    
    // 添加动画效果
    setTimeout(() => {
        detailPanel.classList.add('show');
    }, 100);
}

// ========== 隐藏城市详情面板 ==========
function hideCityDetails() {
    if (cityDetailPanel) {
        cityDetailPanel.classList.remove('show');
        setTimeout(() => {
            if (cityDetailPanel && cityDetailPanel.parentNode) {
                cityDetailPanel.parentNode.removeChild(cityDetailPanel);
            }
            cityDetailPanel = null;
        }, 300);
    }
}

// ========== 城市防御激活 ==========
function activateCityDefense(cityName) {
    // 找到城市位置
    const cityKey = Object.keys(cities).find(key => cities[key].name === cityName);
    if (cityKey) {
        const pos = getCityPosition(cityKey);
        defenses.push(new Defense(pos));
        pushEventLog(`<li class="defense-activate">🛡️ <b>${cityName}</b> Defense System Activated <span>Defense Online</span></li>`);
    }
}

// ========== 重置视图函数 ==========
function resetView() {
    focusedCity = null;
    isZoomedIn = false;
    targetScale = 1.0;
    targetOffsetX = 0;
    targetOffsetY = 0;
    
    // 隐藏城市详情面板
    hideCityDetails();
    
    pushEventLog(`<li class="view-reset">🌍 <b>Global View</b> <span>View Reset</span></li>`);
}

// ========== 鼠标点击事件 ==========
canvas.addEventListener('click', function(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // 检查是否点击了城市
    const clickedCity = getCityAtPosition(x, y);
    
    if (clickedCity) {
        if (focusedCity === clickedCity.key) {
            // 如果点击的是当前聚焦的城市，则重置视图
            resetView();
        } else {
            // 聚焦到新城市
            focusOnCity(clickedCity.key);
        }
    } else if (isZoomedIn) {
        // 如果当前处于放大状态且点击了空白区域，重置视图
        resetView();
    }
});

// ========== 地图滚轮缩放事件 ==========
window.addEventListener('wheel', function(e) {
    if (e.ctrlKey) return; // 避免和浏览器缩放冲突
    
    // 检查是否在左下角窗口上
    const eventLog = document.getElementById('event-log');
    const rect = eventLog.getBoundingClientRect();
    const mouseX = e.clientX;
    const mouseY = e.clientY;
    const isOnEventLog = mouseX >= rect.left && mouseX <= rect.right && mouseY >= rect.top && mouseY <= rect.bottom;
    
    if (!isOnEventLog) {
        // 在其他区域，控制地图缩放
        if (e.deltaY < 0) {
            // 向上滚动，放大
            targetScale += 0.08;
        } else {
            // 向下滚动，缩小
            targetScale -= 0.08;
        }
        targetScale = Math.max(minScale, Math.min(maxScale, targetScale));
        
        // 如果缩放到接近全局视图，重置聚焦状态
        if (targetScale <= 1.2 && isZoomedIn) {
            resetView();
        }
        
        e.preventDefault();
    }
}, { passive: false });

// 设置画布尺寸
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// 全局变量
let normalFlows = [];
let attacks = [];
let defenses = [];
let particles = [];
let explosions = [];
let regions = {};
let maxFlowsPeak = 0;

let startTime = Date.now();
let timeProgress = 0;
let totalDuration = 90000; // 90秒
let frameCount = 0;
let lastFPSUpdate = Date.now();
let fps = 0;

// 终端和阶段控制
let phase2Triggered = false;
let phase3Triggered = false;
let phase4Triggered = false;
let currentStage = 1;
let phase3StartTime = 0;
let terminalHistory = [];
let defScriptReady = false; // 标记./def.sh脚本是否准备就绪

// 性能控制 - 高质量模式默认参数
let maxNormalFlows = 120;
let maxParticles = 180;
let frameSkip = 1;

// 性能监控
let performanceMode = 'high'; // auto, high, low - 默认高质量
let avgFrameTime = 16.67; // 目标60fps

// 颜色主题
const colors = {
    normal: 'rgba(100, 150, 255, 0.4)',
    attack: 'rgba(255, 50, 50, 0.8)',
    defense: 'rgba(50, 255, 100, 0.8)',
    explosion: 'rgba(255, 255, 200, 0.8)'
};

// 城市坐标和详细信息 (按比例调整到当前屏幕)
const cities = {
    'NewYork': {
        x: 0.28, y: 0.352, 
        name: 'New York',
        country: 'United States',
        population: '8.4M',
        timezone: 'UTC-5',
        threatLevel: 'High',
        defenseStatus: 'Active',
        connections: 156,
        description: 'Major financial hub with high cyber activity'
    },
    'SanFrancisco': {
        x: 0.176, y: 0.39, 
        name: 'San Francisco',
        country: 'United States',
        population: '0.9M',
        timezone: 'UTC-8',
        threatLevel: 'Medium',
        defenseStatus: 'Active',
        connections: 89,
        description: 'Tech capital with advanced security systems'
    },
    'London': {
        x: 0.490, y: 0.283, 
        name: 'London',
        country: 'United Kingdom',
        population: '9.0M',
        timezone: 'UTC+0',
        threatLevel: 'High',
        defenseStatus: 'Active',
        connections: 203,
        description: 'Global financial center with extensive networks'
    },
    'Berlin': {
        x: 0.52, y: 0.285, 
        name: 'Berlin',
        country: 'Germany',
        population: '3.7M',
        timezone: 'UTC+1',
        threatLevel: 'Medium',
        defenseStatus: 'Active',
        connections: 134,
        description: 'European tech hub with strong cyber defenses'
    },
    'Moscow': {
        x: 0.595, y: 0.238, 
        name: 'Moscow',
        country: 'Russia',
        population: '12.5M',
        timezone: 'UTC+3',
        threatLevel: 'Critical',
        defenseStatus: 'Fortified',
        connections: 178,
        description: 'Strategic node with advanced threat detection'
    },
    'Tokyo': {
        x: 0.863, y: 0.390, 
        name: 'Tokyo',
        country: 'Japan',
        population: '14.0M',
        timezone: 'UTC+9',
        threatLevel: 'High',
        defenseStatus: 'Active',
        connections: 267,
        description: 'Asia-Pacific hub with cutting-edge technology'
    },
    'Beijing': {
        x: 0.792, y: 0.361, 
        name: 'Beijing',
        country: 'China',
        population: '21.5M',
        timezone: 'UTC+8',
        threatLevel: 'High',
        defenseStatus: 'Fortified',
        connections: 298,
        description: 'Major data center with extensive monitoring'
    },
    'Seoul': {
        x: 0.830, y: 0.390, 
        name: 'Seoul',
        country: 'South Korea',
        population: '9.7M',
        timezone: 'UTC+9',
        threatLevel: 'Medium',
        defenseStatus: 'Active',
        connections: 145,
        description: 'High-tech city with advanced infrastructure'
    },
    'Mumbai': {
        x: 0.71, y: 0.525, 
        name: 'Mumbai',
        country: 'India',
        population: '20.4M',
        timezone: 'UTC+5:30',
        threatLevel: 'Medium',
        defenseStatus: 'Developing',
        connections: 167,
        description: 'Growing tech center with emerging defenses'
    },
    'Singapore': {
        x: 0.785, y: 0.615, 
        name: 'Singapore',
        country: 'Singapore',
        population: '5.9M',
        timezone: 'UTC+8',
        threatLevel: 'Low',
        defenseStatus: 'Advanced',
        connections: 234,
        description: 'Smart city with state-of-the-art security'
    },
    'Dubai': {
        x: 0.642, y: 0.469, 
        name: 'Dubai',
        country: 'UAE',
        population: '3.4M',
        timezone: 'UTC+4',
        threatLevel: 'Medium',
        defenseStatus: 'Active',
        connections: 123,
        description: 'Regional hub with modern cyber infrastructure'
    },
    'SaoPaulo': {
        x: 0.365, y: 0.769, 
        name: 'São Paulo',
        country: 'Brazil',
        population: '12.3M',
        timezone: 'UTC-3',
        threatLevel: 'High',
        defenseStatus: 'Developing',
        connections: 98,
        description: 'South American center with growing threats'
    },
    'Lagos': {
        x: 0.51, y: 0.580, 
        name: 'Lagos',
        country: 'Nigeria',
        population: '15.4M',
        timezone: 'UTC+1',
        threatLevel: 'High',
        defenseStatus: 'Basic',
        connections: 67,
        description: 'Emerging market with increasing cyber risks'
    },
    'Johannesburg': {
        x: 0.570, y: 0.802, 
        name: 'Johannesburg',
        country: 'South Africa',
        population: '5.6M',
        timezone: 'UTC+2',
        threatLevel: 'Medium',
        defenseStatus: 'Developing',
        connections: 89,
        description: 'African financial hub with evolving security'
    },
    'Sydney': {
        x: 0.896, y: 0.833, 
        name: 'Sydney',
        country: 'Australia',
        population: '5.3M',
        timezone: 'UTC+10',
        threatLevel: 'Low',
        defenseStatus: 'Active',
        connections: 112,
        description: 'Pacific gateway with robust cyber defenses'
    }
};

// 将相对坐标转换为绝对坐标
function getCityPosition(cityKey) {
    const city = cities[cityKey];
    return {
        x: city.x * canvas.width,
        y: city.y * canvas.height,
        name: city.name
    };
}

// 初始化区域
function initializeRegions() {
    regions = {
        'NorthAmerica': new Region('NorthAmerica', 0.078, 0.231, 0.234, 0.370),
        'Europe': new Region('Europe', 0.458, 0.231, 0.182, 0.278),
        'Asia': new Region('Asia', 0.651, 0.259, 0.286, 0.463),
        'Africa': new Region('Africa', 0.469, 0.463, 0.182, 0.370),
        'SouthAmerica': new Region('SouthAmerica', 0.260, 0.556, 0.156, 0.370),
        'Oceania': new Region('Oceania', 0.833, 0.694, 0.130, 0.185)
    };
}

// 绘制星空背景
function drawStarField() {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    for (let i = 0; i < 150; i++) {
        const x = (Math.sin(i * 123.456) * 0.5 + 0.5) * canvas.width;
        const y = (Math.cos(i * 789.012) * 0.5 + 0.5) * canvas.height;
        const size = Math.random() * 2 + 1;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
    }
}

// 全局变量：SVG地图
let worldMapSVG = null;
let worldMapImage = null;

// 加载世界地图SVG
function loadWorldMap() {
    fetch('data/world.svg')
        .then(response => response.text())
        .then(svgText => {
            // 创建SVG元素
            const parser = new DOMParser();
            const svgDoc = parser.parseFromString(svgText, 'image/svg+xml');
            const svgElement = svgDoc.documentElement;

            // 获取原始SVG尺寸
            let svgWidth = parseFloat(svgElement.getAttribute('width')) || 1024;
            let svgHeight = parseFloat(svgElement.getAttribute('height')) || 512;
            if (svgElement.hasAttribute('viewBox')) {
                const vb = svgElement.getAttribute('viewBox').split(/\s+/);
                svgWidth = parseFloat(vb[2]);
                svgHeight = parseFloat(vb[3]);
            } else {
                svgElement.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);
            }

            // 不做任何颜色处理，直接序列化SVG
            const svgData = new XMLSerializer().serializeToString(svgElement);
            const svgBlob = new Blob([svgData], {type: 'image/svg+xml;charset=utf-8'});
            const url = URL.createObjectURL(svgBlob);

            worldMapImage = new Image();
            worldMapImage.onload = function() {
                worldMapImage._svgWidth = svgWidth;
                worldMapImage._svgHeight = svgHeight;
                URL.revokeObjectURL(url);
                console.log('World map loaded successfully');
                document.getElementById('map-status').textContent = 'SVG Loaded';
            };
            worldMapImage.onerror = function() {
                console.error('Failed to load world-map.svg from data folder');
                document.getElementById('map-status').textContent = 'SVG Failed - Using Simple Map';
                // 如果加载失败，使用备用的简化地图
                useSimpleMap();
            };
            worldMapImage.src = url;
        })
        .catch(error => {
            console.error('Error loading world-map.svg:', error);
            document.getElementById('map-status').textContent = 'SVG Load Error - Using Simple Map';
            useSimpleMap();
        });
}

// 备用简化地图
function useSimpleMap() {
    document.getElementById('map-status').textContent = 'Simple Map';
    // 创建简化的世界地图轮廓
    worldMapImage = new Image();
    const canvas2 = document.createElement('canvas');
    canvas2.width = canvas.width;
    canvas2.height = canvas.height - 100;
    const ctx2 = canvas2.getContext('2d');
    
    // 绘制简化的大陆轮廓
    ctx2.fillStyle = 'rgba(40, 60, 80, 0.3)';
    ctx2.strokeStyle = 'rgba(80, 120, 160, 0.5)';
    ctx2.lineWidth = 1;
    
    // 简化的大陆形状
    drawSimpleContinent(ctx2, 0.078, 0.231, 0.234, 0.370); // North America
    drawSimpleContinent(ctx2, 0.458, 0.231, 0.182, 0.278); // Europe
    drawSimpleContinent(ctx2, 0.651, 0.259, 0.286, 0.463); // Asia
    drawSimpleContinent(ctx2, 0.469, 0.463, 0.182, 0.370); // Africa
    drawSimpleContinent(ctx2, 0.260, 0.556, 0.156, 0.370); // South America
    drawSimpleContinent(ctx2, 0.833, 0.694, 0.130, 0.185); // Oceania
    
    worldMapImage.src = canvas2.toDataURL();
}

function drawSimpleContinent(ctx2, x, y, w, h) {
    const px = x * canvas2.width;
    const py = y * canvas2.height;
    const pw = w * canvas2.width;
    const ph = h * canvas2.height;
    
    ctx2.beginPath();
    ctx2.roundRect(px, py, pw, ph, 10);
    ctx2.fill();
    ctx2.stroke();
}

// 绘制世界地图
function drawWorldMap() {
    if (worldMapImage && worldMapImage.complete) {
        // 计算缩放比例和偏移，使地图完整居中显示
        const mapY = 100;
        const drawW = canvas.width;
        const drawH = canvas.height - mapY;
        const svgW = worldMapImage._svgWidth || worldMapImage.width;
        const svgH = worldMapImage._svgHeight || worldMapImage.height;
        const scale = Math.min(drawW / svgW, drawH / svgH);
        const offsetX = (drawW - svgW * scale) / 2;
        const offsetY = mapY + (drawH - svgH * scale) / 2;

        ctx.save();
        ctx.globalAlpha = 0.08; // 降低地图底色亮度
        ctx.drawImage(worldMapImage, 0, 0, svgW, svgH, offsetX, offsetY, svgW * scale, svgH * scale);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = 0.25; // 降低地图线条亮度
        ctx.strokeStyle = 'rgba(80, 120, 160, 0.8)';
        ctx.lineWidth = 1.5;
        ctx.drawImage(worldMapImage, 0, 0, svgW, svgH, offsetX, offsetY, svgW * scale, svgH * scale);
        ctx.restore();
    }
    
    // 绘制城市（在同一个变换上下文中）
    drawCities();
}

// 绘制城市
function drawCities() {
    const pulse = Math.sin(frameCount * 0.01) * 30 + 190;
    const time = Date.now() * 0.001;
    
    Object.keys(cities).forEach(cityKey => {
        const pos = getCityPosition(cityKey);
        const city = cities[cityKey];
        const isFocused = focusedCity === cityKey;
        
        // 根据威胁等级设置颜色
        let cityColor = 'rgba(100, 150, 255, 0.2)';
        let coreColor = `rgba(150, 200, 255, ${pulse / 255})`;
        
        if (city.threatLevel === 'Critical') {
            cityColor = 'rgba(255, 50, 50, 0.3)';
            coreColor = `rgba(255, 100, 100, ${pulse / 255})`;
        } else if (city.threatLevel === 'High') {
            cityColor = 'rgba(255, 150, 50, 0.25)';
            coreColor = `rgba(255, 180, 100, ${pulse / 255})`;
        } else if (city.threatLevel === 'Low') {
            cityColor = 'rgba(50, 255, 100, 0.2)';
            coreColor = `rgba(100, 255, 150, ${pulse / 255})`;
        }
        
        // 如果是聚焦城市，增强视觉效果
        if (isFocused) {
            // 多层光圈效果
            for (let i = 0; i < 4; i++) {
                const radius = 30 + i * 15 + Math.sin(time * 2 + i) * 8;
                const alpha = 0.15 - i * 0.03;
                ctx.fillStyle = `rgba(100, 200, 255, ${alpha})`;
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
                ctx.fill();
            }
            
            // 旋转的六边形指示器
            ctx.strokeStyle = 'rgba(100, 200, 255, 0.8)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI * 2 / 6) * i + time * 0.5;
                const radius = 35 + Math.sin(time * 3) * 5;
                const x = pos.x + Math.cos(angle) * radius;
                const y = pos.y + Math.sin(angle) * radius;
                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.closePath();
            ctx.stroke();
            
            // 聚焦城市的特殊核心
            ctx.fillStyle = `rgba(100, 200, 255, ${0.9 + Math.sin(time * 4) * 0.1})`;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, 10 + Math.sin(time * 3) * 2, 0, Math.PI * 2);
            ctx.fill();
            
            // 发光效果
            ctx.shadowColor = 'rgba(100, 200, 255, 0.8)';
            ctx.shadowBlur = 20;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        } else {
            // 普通城市光圈
            ctx.fillStyle = cityColor;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, 20, 0, Math.PI * 2);
            ctx.fill();
            
            // 城市核心
            ctx.fillStyle = coreColor;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, 6, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // 城市名称 - 聚焦时更大更亮
        if (isFocused) {
            ctx.fillStyle = 'rgba(255, 255, 255, 1)';
            ctx.font = 'bold 16px Courier New';
            ctx.shadowColor = 'rgba(100, 200, 255, 0.8)';
            ctx.shadowBlur = 10;
        } else {
            ctx.fillStyle = 'rgba(200, 220, 255, 0.7)';
            ctx.font = '12px Courier New';
            ctx.shadowBlur = 0;
        }
        ctx.textAlign = 'center';
        ctx.fillText(pos.name, pos.x, pos.y - (isFocused ? 25 : 15));
        ctx.shadowBlur = 0;
        
        // 显示连接数量（仅在放大时）
        if (isFocused && currentScale > 2) {
            ctx.fillStyle = 'rgba(200, 220, 255, 0.6)';
            ctx.font = '10px Courier New';
            ctx.fillText(`${city.connections} connections`, pos.x, pos.y + 35);
        }
    });
}

// 网络流类
class NetworkFlow {
    constructor(start, end, color) {
        this.start = start;
        this.end = end;
        this.current = {x: start.x, y: start.y};
        this.progress = 0;
        this.color = color;
        this.alive = true;
        this.speed = Math.random() * 0.005 + 0.01;
    }
    
    update() {
        this.progress += this.speed;
        this.current.x = this.start.x + (this.end.x - this.start.x) * this.progress;
        this.current.y = this.start.y + (this.end.y - this.start.y) * this.progress;
        if (this.progress >= 1) {
            this.alive = false;
        }
    }
    
    draw() {
        const alpha = (1 - this.progress) * 0.8;
        
        // 绘制轨迹线
        ctx.strokeStyle = this.color.replace('0.4', alpha.toString());
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(this.start.x, this.start.y);
        ctx.lineTo(this.current.x, this.current.y);
        ctx.stroke();
        
        // 绘制移动点
        ctx.fillStyle = this.color.replace('0.4', (alpha * 0.95).toString());
        ctx.beginPath();
        ctx.arc(this.current.x, this.current.y, 5, 0, Math.PI * 2);
        ctx.fill();
    }
    
    isDead() {
        return !this.alive;
    }
}

// 攻击类
class Attack {
    constructor(start, end) {
        this.start = start;
        this.end = end;
        this.current = {x: start.x, y: start.y};
        this.progress = 0;
        this.alive = true;
        this.trail = [];
        this.pulseTime = Math.random() * Math.PI * 2; // 用于红色脉动效果
        
        // 贝塞尔曲线控制点
        this.control = {
            x: (start.x + end.x) / 2 + (end.y - start.y) * 0.3,
            y: (start.y + end.y) / 2 + (start.x - end.x) * 0.3
        };
    }
    
    update() {
        this.progress += 0.02;
        this.pulseTime += 0.15; // 更新脉动时间
        
        // 贝塞尔曲线插值
        const t = this.progress;
        const p1x = this.start.x + (this.control.x - this.start.x) * t;
        const p1y = this.start.y + (this.control.y - this.start.y) * t;
        const p2x = this.control.x + (this.end.x - this.control.x) * t;
        const p2y = this.control.y + (this.end.y - this.control.y) * t;
        
        this.current.x = p1x + (p2x - p1x) * t;
        this.current.y = p1y + (p2y - p1y) * t;
        
        this.trail.push({x: this.current.x, y: this.current.y});
        if (this.trail.length > 15) {
            this.trail.shift();
        }
        
        if (this.progress >= 1) {
            this.alive = false;
            explosions.push(new Explosion(this.end, colors.attack));
            // 记录事件：攻击成功
            let atkFrom = null, atkTo = null;
            for (const key in cities) {
                if (Math.abs(this.start.x - cities[key].x * canvas.width) < 2 && Math.abs(this.start.y - cities[key].y * canvas.height) < 2) atkFrom = cities[key].name;
                if (Math.abs(this.end.x - cities[key].x * canvas.width) < 2 && Math.abs(this.end.y - cities[key].y * canvas.height) < 2) atkTo = cities[key].name;
            }
            atkFrom = atkFrom || 'Unknown';
            atkTo = atkTo || 'Unknown';
            pushEventLog(`<li class="attack-success">💥 <b>${atkFrom}</b> → <b>${atkTo}</b> <span>Attack Success</span></li>`);
        }
    }
    
    draw() {
        ctx.globalAlpha = 1;
        
        // 第二阶段：纯红色效果
        if (phase2Triggered && !phase3Triggered) {
            // 红色脉动强度
            const pulseIntensity = Math.sin(this.pulseTime) * 0.3 + 0.7;
            
            // 绘制红色轨迹
            for (let i = 1; i < this.trail.length; i++) {
                const alpha = (i / this.trail.length) * pulseIntensity;
                const redIntensity = Math.floor(255 * pulseIntensity);
                ctx.strokeStyle = `rgba(${redIntensity}, 30, 30, ${alpha})`;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(this.trail[i-1].x, this.trail[i-1].y);
                ctx.lineTo(this.trail[i].x, this.trail[i].y);
                ctx.stroke();
            }
            
            // 绘制红色攻击点
            const coreRed = Math.floor(255 * pulseIntensity);
            ctx.fillStyle = `rgba(${coreRed}, 50, 50, 1)`;
            ctx.beginPath();
            ctx.arc(this.current.x, this.current.y, 8 + Math.sin(this.pulseTime) * 2, 0, Math.PI * 2);
            ctx.fill();
            
            // 红色光晕
            ctx.fillStyle = `rgba(${coreRed}, 30, 30, ${0.4 * pulseIntensity})`;
            ctx.beginPath();
            ctx.arc(this.current.x, this.current.y, 25 + Math.sin(this.pulseTime * 1.5) * 5, 0, Math.PI * 2);
            ctx.fill();
        }
        // 第三阶段：纯绿色效果
        else if (phase3Triggered) {
            // 绿色脉动算法
            const time = Date.now() * 0.001;
            const waveA = Math.sin(time * 2.3 + this.progress * 8);
            const waveB = Math.cos(time * 1.7 + this.progress * 6);
            const waveC = Math.sin(time * 3.1 + this.current.x * 0.01);
            
            // 动态绿色强度
            const greenIntensity = (waveA * waveC + 1) * 0.5;
            const pulseIntensity = (waveB + 1) * 0.5;
            
            // 绘制绿色轨迹
            for (let i = 1; i < this.trail.length; i++) {
                const alpha = i / this.trail.length;
                const segmentTime = time + i * 0.1;
                const segmentGreen = Math.floor(255 * (Math.sin(segmentTime * 1.8) * 0.3 + 0.7));
                
                ctx.strokeStyle = `rgba(30, ${segmentGreen}, 30, ${alpha})`;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(this.trail[i-1].x, this.trail[i-1].y);
                ctx.lineTo(this.trail[i].x, this.trail[i].y);
                ctx.stroke();
            }
            
            // 绘制绿色攻击点
            const coreGreen = Math.floor(255 * greenIntensity);
            
            // 主核心
            ctx.fillStyle = `rgba(50, ${coreGreen}, 50, 1)`;
            ctx.beginPath();
            ctx.arc(this.current.x, this.current.y, 8 + waveA * 2, 0, Math.PI * 2);
            ctx.fill();
            
            // 多层绿色光晕效果
            for (let layer = 0; layer < 3; layer++) {
                const layerTime = time + layer * 0.5;
                const layerGreen = Math.floor(255 * (Math.cos(layerTime * 1.2) * 0.3 + 0.7));
                const layerAlpha = 0.3 - layer * 0.08;
                const layerRadius = 20 + layer * 8 + Math.sin(layerTime * 2) * 3;
                
                ctx.fillStyle = `rgba(30, ${layerGreen}, 30, ${layerAlpha})`;
                ctx.beginPath();
                ctx.arc(this.current.x, this.current.y, layerRadius, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        // 其他阶段保持原有效果
        else {
            // 绘制轨迹
            for (let i = 1; i < this.trail.length; i++) {
                const alpha = i / this.trail.length;
                ctx.strokeStyle = `rgba(255, 50, 50, ${alpha})`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(this.trail[i-1].x, this.trail[i-1].y);
                ctx.lineTo(this.trail[i].x, this.trail[i].y);
                ctx.stroke();
            }
            
            // 绘制攻击点
            ctx.fillStyle = 'rgba(255, 100, 100, 1)';
            ctx.beginPath();
            ctx.arc(this.current.x, this.current.y, 8, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = 'rgba(255, 50, 50, 0.3)';
            ctx.beginPath();
            ctx.arc(this.current.x, this.current.y, 20, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    getCurrentPos() {
        return this.current;
    }
    
    isDead() {
        return !this.alive;
    }
}

// 防御类
class Defense {
    constructor(pos) {
        this.pos = pos;
        this.radius = 10;
        this.pulseTime = Math.random() * Math.PI * 2; // 随机初始相位
        this.alive = true;
        this.lifeTime = 300;
        this.waveOffset = Math.random() * Math.PI * 2; // 用于第三阶段的波动效果
    }
    
    update() {
        this.pulseTime += 0.1;
        const targetRadius = 50 + Math.sin(this.pulseTime) * 4;
        this.radius = this.radius + (targetRadius - this.radius) * 0.15;
        this.lifeTime--;
        if (this.lifeTime <= 0) {
            this.alive = false;
        }
    }
    
    draw() {
        let alpha = 0.8;
        if (this.lifeTime < 60) {
            alpha = this.lifeTime / 60 * 0.8;
        }
        
        // 第三阶段：增强的纯绿色防御效果
        if (phase3Triggered && !phase4Triggered) {
            const time = Date.now() * 0.001;
            
            // 多重波动算法
            const wave1 = Math.sin(time * 2.5 + this.waveOffset);
            const wave2 = Math.cos(time * 1.8 + this.waveOffset + Math.PI * 0.5);
            const wave3 = Math.sin(time * 3.2 + this.pos.x * 0.01);
            const wave4 = Math.cos(time * 2.1 + this.pos.y * 0.01);
            
            // 动态绿色强度计算
            const greenIntensity1 = (wave1 * wave3 + 1) * 0.5;
            const greenIntensity2 = (wave2 * wave4 + 1) * 0.5;
            
            // 多层防御圈
            for (let layer = 0; layer < 4; layer++) {
                const layerTime = time + layer * 0.3;
                const layerRadius = this.radius + layer * 12 + Math.sin(layerTime * 2) * 4;
                const layerGreen = Math.floor(255 * (greenIntensity1 * (0.9 - layer * 0.1) + 0.1));
                const layerAlpha = alpha * (0.8 - layer * 0.15);
                
                ctx.strokeStyle = `rgba(30, ${layerGreen}, 50, ${layerAlpha})`;
                ctx.lineWidth = 3 - layer * 0.5;
                ctx.beginPath();
                ctx.arc(this.pos.x, this.pos.y, layerRadius, 0, Math.PI * 2);
                ctx.stroke();
            }
            
            // 动态防御核心
            const coreGreen = Math.floor(255 * greenIntensity2);
            ctx.fillStyle = `rgba(50, ${coreGreen}, 80, ${alpha})`;
            ctx.beginPath();
            ctx.arc(this.pos.x, this.pos.y, 12 + wave1 * 3, 0, Math.PI * 2);
            ctx.fill();
            
            // 动态六边形防御网
            const hexGreen = Math.floor(255 * ((greenIntensity1 + greenIntensity2) * 0.5));
            ctx.strokeStyle = `rgba(40, ${hexGreen}, 60, ${alpha * 0.6})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI * 2 / 6) * i + this.pulseTime * 0.3 + wave2 * 0.2;
                const radiusVar = this.radius + Math.sin(time * 3 + i) * 6;
                const x = this.pos.x + Math.cos(angle) * radiusVar;
                const y = this.pos.y + Math.sin(angle) * radiusVar;
                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.closePath();
            ctx.stroke();
            
            // 额外的旋转防御环
            const ringGreen = Math.floor(255 * (greenIntensity1 * 0.8 + 0.2));
            ctx.strokeStyle = `rgba(20, ${ringGreen}, 40, ${alpha * 0.4})`;
            ctx.lineWidth = 1;
            for (let ring = 0; ring < 3; ring++) {
                const ringRadius = this.radius * 0.7 + ring * 8;
                const ringRotation = time * (1.5 + ring * 0.5) + this.waveOffset;
                ctx.beginPath();
                for (let i = 0; i < 8; i++) {
                    const angle = (Math.PI * 2 / 8) * i + ringRotation;
                    const x = this.pos.x + Math.cos(angle) * ringRadius;
                    const y = this.pos.y + Math.sin(angle) * ringRadius;
                    if (i === 0) {
                        ctx.moveTo(x, y);
                    } else {
                        ctx.lineTo(x, y);
                    }
                }
                ctx.closePath();
                ctx.stroke();
            }
        }
        // 其他阶段保持原有绿色效果
        else {
            // 防御圈
            ctx.strokeStyle = `rgba(50, 255, 100, ${alpha})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.pos.x, this.pos.y, this.radius, 0, Math.PI * 2);
            ctx.stroke();
            
            // 防御核心
            ctx.fillStyle = `rgba(100, 255, 150, ${alpha})`;
            ctx.beginPath();
            ctx.arc(this.pos.x, this.pos.y, 10, 0, Math.PI * 2);
            ctx.fill();
            
            // 六边形防御网
            ctx.strokeStyle = `rgba(50, 255, 100, ${alpha * 0.3})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI * 2 / 6) * i + this.pulseTime * 0.3;
                const x = this.pos.x + Math.cos(angle) * this.radius;
                const y = this.pos.y + Math.sin(angle) * this.radius;
                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.closePath();
            ctx.stroke();
        }
    }
    
    isDead() {
        return !this.alive;
    }
}

// 区域类
class Region {
    constructor(name, x, y, w, h) {
        this.name = name;
        this.x = x * canvas.width;
        this.y = y * canvas.height;
        this.w = w * canvas.width;
        this.h = h * canvas.height;
        this.status = 0;
    }
    
    update() {
        this.status *= 0.985;
    }
    
    underAttack() {
        this.status = Math.max(-1, this.status - 0.4);
    }
    
    activateDefense() {
        this.status = Math.min(1, this.status + 0.3);
    }
    
    contains(point) {
        return point.x > this.x && point.x < this.x + this.w && 
               point.y > this.y && point.y < this.y + this.h;
    }
}

// 粒子类
class Particle {
    constructor(pos, vel, color) {
        this.pos = {x: pos.x, y: pos.y};
        this.vel = vel;
        this.color = color;
        this.maxLife = this.life = Math.random() * 30 + 30;
        this.size = Math.random() * 2 + 1.5;
    }
    
    update() {
        this.pos.x += this.vel.x;
        this.pos.y += this.vel.y;
        this.vel.x *= 0.98;
        this.vel.y *= 0.98;
        this.life--;
    }
    
    draw() {
        const alpha = this.life / this.maxLife;
        ctx.fillStyle = this.color.replace(/[\d\.]+\)$/g, `${alpha})`);
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
    
    isDead() {
        return this.life <= 0;
    }
}

// 爆炸类
class Explosion {
    constructor(pos, color = colors.explosion) {
        this.pos = pos;
        this.radius = 0;
        this.maxRadius = Math.random() * 20 + 30;
        this.maxLife = this.life = 40;
        this.color = color;
    }
    
    update() {
        this.radius += (this.maxRadius - this.radius) * 0.15;
        this.life--;
    }
    
    draw() {
        const progress = 1 - (this.life / this.maxLife);
        // 提高爆炸可见性
        const alpha = Math.sin(progress * Math.PI) * 0.95;
        ctx.strokeStyle = this.color.replace(/[\d\.]+\)$/g, `${alpha})`);
        ctx.lineWidth = 3 - progress * 2;
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = this.color.replace(/([\d\.]+)\)$/g, (m, a) => (parseFloat(a) * 0.5) + ')');
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.radius * 0.8, 0, Math.PI * 2);
        ctx.fill();
    }
    
    isDead() {
        return this.life <= 0;
    }
}

// 初始化
function init() {
    initializeRegions();
    createInitialNetworkFlows();
    loadWorldMap();
}

// 创建初始网络流
function createInitialNetworkFlows() {
    const cityNames = Object.keys(cities);
    // 初始只生成较少的流量，后续逐步补充
    const initialFlows = 20;
    for (let i = 0; i < initialFlows; i++) {
        const from = cityNames[Math.floor(Math.random() * cityNames.length)];
        let to = cityNames[Math.floor(Math.random() * cityNames.length)];
        while (to === from) {
            to = cityNames[Math.floor(Math.random() * cityNames.length)];
        }
        const start = getCityPosition(from);
        const end = getCityPosition(to);
        normalFlows.push(new NetworkFlow(start, end, colors.normal));
    }
}

// 创建单个网络流
function createNormalFlow() {
    if (normalFlows.length >= maxNormalFlows) return;
    
    const cityNames = Object.keys(cities);
    const from = cityNames[Math.floor(Math.random() * cityNames.length)];
    let to = cityNames[Math.floor(Math.random() * cityNames.length)];
    while (to === from) {
        to = cityNames[Math.floor(Math.random() * cityNames.length)];
    }
    const start = getCityPosition(from);
    const end = getCityPosition(to);
    normalFlows.push(new NetworkFlow(start, end, colors.normal));
}

// 发起攻击
function launchAttack() {
    const cityNames = Object.keys(cities);
    const from = cityNames[Math.floor(Math.random() * cityNames.length)];
    let to = cityNames[Math.floor(Math.random() * cityNames.length)];
    while (to === from) {
        to = cityNames[Math.floor(Math.random() * cityNames.length)];
    }
    const start = getCityPosition(from);
    const end = getCityPosition(to);
    attacks.push(new Attack(start, end));
    
    // 标记区域受攻击
    Object.values(regions).forEach(region => {
        if (region.contains(end)) {
            region.underAttack();
        }
    });
    // 记录事件
    pushEventLog(`<li class="attack-launch">🗡️ <b>${cities[from].name}</b> → <b>${cities[to].name}</b> <span>Attack Launched</span></li>`);
}

// 激活防御
function activateDefense() {
    const cityNames = Object.keys(cities);
    const source = cityNames[Math.floor(Math.random() * cityNames.length)];
    const pos = getCityPosition(source);
    defenses.push(new Defense(pos));
    
    // 标记区域激活防御
    Object.values(regions).forEach(region => {
        if (region.contains(pos)) {
            region.activateDefense();
        }
    });
    // 记录事件
    pushEventLog(`<li class="defense-activate">🛡️ <b>${pos.name}</b> <span>Defense Activated</span></li>`);
}

// 检查碰撞
function checkCollisions() {
    for (let i = attacks.length - 1; i >= 0; i--) {
        const attack = attacks[i];
        for (let j = defenses.length - 1; j >= 0; j--) {
            const defense = defenses[j];
            const dist = Math.sqrt(
                Math.pow(attack.getCurrentPos().x - defense.pos.x, 2) +
                Math.pow(attack.getCurrentPos().y - defense.pos.y, 2)
            );
            if (dist < defense.radius) {
                // 爆炸颜色偏红
                explosions.push(new Explosion(attack.getCurrentPos(), 'rgba(255, 80, 80, 0.8)'));
                // 创建粒子效果，颜色偏红
                const particleCount = Math.min(15, maxParticles - particles.length);
                for (let k = 0; k < particleCount; k++) {
                    const vel = {
                        x: (Math.random() - 0.5) * 12,
                        y: (Math.random() - 0.5) * 12
                    };
                    // 粒子颜色红绿混合
                    const color = k % 2 === 0 ? 'rgba(255, 80, 80, 0.8)' : 'rgba(100, 255, 150, 0.7)';
                    particles.push(new Particle(attack.getCurrentPos(), vel, color));
                }
                // 记录事件：防御成功
                let atkFrom = null, atkTo = null;
                for (const key in cities) {
                    if (Math.abs(attack.start.x - cities[key].x * canvas.width) < 2 && Math.abs(attack.start.y - cities[key].y * canvas.height) < 2) atkFrom = cities[key].name;
                    if (Math.abs(attack.end.x - cities[key].x * canvas.width) < 2 && Math.abs(attack.end.y - cities[key].y * canvas.height) < 2) atkTo = cities[key].name;
                }
                atkFrom = atkFrom || 'Unknown';
                atkTo = atkTo || 'Unknown';
                pushEventLog(`<li class="defense-success">🛡️ <b>${atkTo}</b> <span>Defended against <b>${atkFrom}</b></span></li>`);
                attacks.splice(i, 1);
                break;
            }
        }
    }
}

// 基于时间的事件触发
function triggerTimeBasedEvents() {
    // 所有阶段都持续生成蓝色流量，但频率降低，避免遮挡攻击
    if (frameCount % 12 === 0) createNormalFlow();
    
    // 第二阶段只有在手动触发时才开始
    if (phase2Triggered && !phase3Triggered) {
        // 第二阶段：红色攻击流量出现，频率提升
        if (frameCount % 25 === 0) launchAttack();
        if (frameCount % 30 === 0 && normalFlows.length > 40) {
            normalFlows.splice(Math.floor(Math.random() * normalFlows.length), 1);
        }
    } else if (phase3Triggered && !phase4Triggered) {
        // 第三阶段：有攻击和防御，需要手动触发 ./def.sh 才开始，不会随时间自动开始
        if (frameCount % 20 === 0) launchAttack();
        if (frameCount % 30 === 0 && attacks.length > 0) activateDefense();
        
        // 第三阶段持续30秒后自动进入第四阶段
        if (Date.now() - phase3StartTime > 30000) {
            phase4Triggered = true;
            currentStage = 4;
            updateStageIndicator();
            addTerminalLine('Phase 3 timeout reached. Auto-advancing to Phase 4...', 'terminal-success');
            addTerminalLine('Phase 4: New Order & Warning - ACTIVE', 'terminal-success');
            pushEventLog(`<li class="phase-change">🔄 <b>SYSTEM</b> <span>Phase 4 Auto-triggered after 30s timeout</span></li>`);
        }
    } else if (phase4Triggered) {
        // 第四阶段：蓝色流量和防御都频繁
        if (frameCount % 120 === 0 && attacks.length > 0) activateDefense();
        if (frameCount % 15 === 0) createNormalFlow(); // 增加蓝色流量频率
    }
}

// 性能监控
let frameTimeHistory = [];
let lastFrameTime = performance.now();

function updatePerformance() {
    const now = performance.now();
    const frameTime = now - lastFrameTime;
    lastFrameTime = now;
    
    frameTimeHistory.push(frameTime);
    if (frameTimeHistory.length > 60) frameTimeHistory.shift();
    
    avgFrameTime = frameTimeHistory.reduce((a, b) => a + b, 0) / frameTimeHistory.length;
    
    // 自动调整性能模式
    if (performanceMode === 'auto') {
        if (avgFrameTime > 20) { // 低于50fps
            maxNormalFlows = Math.max(40, maxNormalFlows - 5);
            maxParticles = Math.max(60, maxParticles - 5);
        } else if (avgFrameTime < 14) { // 高于70fps
            maxNormalFlows = Math.min(100, maxNormalFlows + 2);
            maxParticles = Math.min(150, maxParticles + 2);
        }
    }
    
    // 更新性能指示器
    const perfIndicator = document.getElementById('performance-indicator');
    const frameTimeEl = document.getElementById('frame-time');
    const perfModeEl = document.getElementById('perf-mode');
    
    frameTimeEl.textContent = Math.round(avgFrameTime) + 'ms';
    perfModeEl.textContent = performanceMode.charAt(0).toUpperCase() + performanceMode.slice(1);
    
    if (avgFrameTime < 18) {
        perfIndicator.className = 'performance-indicator good';
    } else if (avgFrameTime < 25) {
        perfIndicator.className = 'performance-indicator medium';
    } else {
        perfIndicator.className = 'performance-indicator poor';
    }
}

// 更新阶段展示器
function updateStageIndicator() {
    const stageDots = document.querySelectorAll('.stage-dot');
    const stageIndicator = document.getElementById('stage-indicator');
    const stageProgressLine = document.getElementById('stage-progress-line');
    
    // 更新点的状态
    stageDots.forEach((dot, index) => {
        const stage = index + 1;
        dot.classList.remove('active', 'completed');
        
        if (stage < currentStage) {
            dot.classList.add('completed');
        } else if (stage === currentStage) {
            dot.classList.add('active');
        }
    });
    
    // 更新进度线宽度（从左边10%开始到右边10%结束，总共80%的宽度）
    const progress = Math.max(0, (currentStage - 1) / 3 * 80);
    if (stageProgressLine) {
        stageProgressLine.style.width = progress + '%';
    }
    
    // 更新滑动指示器位置
    // 计算每个阶段点的位置（10% + stage * 80% / 4 - 一半点的宽度）
    const stagePositions = [10, 30, 50, 70]; // 每个阶段点的大致位置百分比
    const currentPosition = stagePositions[currentStage - 1] || 10;
    
    if (stageIndicator) {
        stageIndicator.style.left = currentPosition + '%';
    }
}

// 更新UI
function updateUI() {
    const now = Date.now();
    timeProgress = (now - startTime) / totalDuration;
    timeProgress = Math.max(0, Math.min(1, timeProgress));
    
    // 更新阶段
    let phase = '';
    if (currentStage === 1) {
        phase = 'Phase 1: Global Pulse';
    } else if (currentStage === 2) {
        phase = 'Phase 2: Red Infiltration [MANUAL TRIGGER]';
    } else if (currentStage === 3) {
        phase = 'Phase 3: Blue Counterattack [MANUAL TRIGGER]';
    } else if (currentStage === 4) {
        phase = 'Phase 4: New Order & Warning [AUTO]';
    }
    document.getElementById('phase').textContent = phase;
    
    // 更新阶段展示器
    updateStageIndicator();
    
    // 更新统计信息
    document.getElementById('normal-count').textContent = normalFlows.length;
    document.getElementById('attack-count').textContent = attacks.length;
    document.getElementById('defense-count').textContent = defenses.length;
    document.getElementById('particle-count').textContent = particles.length;
    if (normalFlows.length > maxFlowsPeak) maxFlowsPeak = normalFlows.length;
    document.getElementById('max-flows').textContent = String(maxFlowsPeak);
    
    // 计算实际FPS
    fps = Math.round(1000 / avgFrameTime);
    document.getElementById('fps').textContent = fps;
    
    // 更新性能监控
    if (frameCount % 10 === 0) updatePerformance();
}

// 事件日志相关
// 历史事件完整列表
const eventList = [];
const eventListFull = [];
const maxEventCount = 100;

// 城市搜索相关
let currentSearchCity = ''; // 当前搜索的城市名
// 修改事件推送为可视化格式
function pushEventLog(msg) {
    if (eventList.length >= maxEventCount) eventList.shift();
    eventList.push(msg);
    eventListFull.push(msg);
    renderEventLog();
}
function renderEventLog() {
    const ul = document.getElementById('event-list');
    let filteredEvents = eventList;
    
    // 如果有搜索条件，过滤事件
    if (currentSearchCity && currentSearchCity.toLowerCase() !== 'all') {
        console.log('Filtering events for city:', currentSearchCity);
        filteredEvents = eventList.filter(event => {
            // 将HTML标签去除，只保留文本内容进行搜索
            const textContent = event.replace(/<[^>]*>/g, '').toLowerCase();
            const matches = textContent.includes(currentSearchCity.toLowerCase());
            if (matches) {
                console.log('Found matching event:', textContent);
            }
            return matches;
        });
        console.log('Filtered events count:', filteredEvents.length, 'out of', eventList.length);
    }
    
    ul.innerHTML = filteredEvents.map(e => e).join('');
    ul.scrollTop = ul.scrollHeight;
}
// 全屏历史动画
function showHistoryModal() {
    const eventLog = document.getElementById('event-log');
    const eventList = document.getElementById('event-list');
    eventLog.classList.add('fullscreen');
    
    // 根据搜索条件展示历史
    let filteredHistory = eventListFull;
    if (currentSearchCity && currentSearchCity.toLowerCase() !== 'all') {
        filteredHistory = eventListFull.filter(event => {
            const textContent = event.replace(/<[^>]*>/g, '').toLowerCase();
            return textContent.includes(currentSearchCity.toLowerCase());
        });
    }
    
    eventList.innerHTML = filteredHistory.map(e => e).join('');
    document.getElementById('close-history-btn').style.display = 'block';
}
function closeHistoryModal() {
    const eventLog = document.getElementById('event-log');
    eventLog.classList.remove('fullscreen');
    renderEventLog();
    document.getElementById('close-history-btn').style.display = 'none';
}
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('view-history-btn').onclick = showHistoryModal;
    document.getElementById('close-history-btn').onclick = closeHistoryModal;
    
    // 质量控制按钮
    const qualityBtn = document.getElementById('quality-toggle');
    qualityBtn.onclick = function() {
        if (performanceMode === 'auto') {
            performanceMode = 'high';
            maxNormalFlows = 120;
            maxParticles = 180;
        } else if (performanceMode === 'high') {
            performanceMode = 'low';
            maxNormalFlows = 50;
            maxParticles = 80;
        } else {
            performanceMode = 'auto';
            maxNormalFlows = 80;
            maxParticles = 120;
        }
        qualityBtn.textContent = `Quality: ${performanceMode.charAt(0).toUpperCase() + performanceMode.slice(1)}`;
    };
    
    // 城市搜索功能
    setTimeout(function() {
        const citySearchInput = document.getElementById('city-search');
        if (citySearchInput) {
            console.log('City search input found, adding event listeners');
            citySearchInput.addEventListener('input', function() {
                currentSearchCity = this.value.trim();
                console.log('Searching for city:', currentSearchCity);
                renderEventLog(); // 重新渲染事件列表
            });
            
            // 回车键搜索
            citySearchInput.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') {
                    currentSearchCity = this.value.trim();
                    console.log('Enter pressed, searching for city:', currentSearchCity);
                    renderEventLog();
                }
            });
        } else {
            console.error('City search input not found!');
        }
    }, 100); // 延迟100ms确保DOM完全加载
    
    // 移除全局滚轮事件，只在左下角窗口上处理滚轮事件
    // 这个功能已经在下面的专门事件处理器中实现
});

// ========== 新增：左下角窗口缩放灵敏度优化 ==========
let eventLogScale = 1.0;
let eventLogTargetScale = 1.0;
let eventLogMinScale = 0.7;
let eventLogMaxScale = 1.3;
let eventLogWheelDeltaSum = 0;
const eventLogWheelThreshold = 60; // 触发缩放的阈值
const eventLogStep = 0.12; // 每次缩放步长
const eventLog = document.getElementById('event-log');

window.addEventListener('wheel', function(e) {
    if (e.ctrlKey) return;
    // 判断鼠标是否悬停在左下角窗口上
    const rect = eventLog.getBoundingClientRect();
    const mouseX = e.clientX;
    const mouseY = e.clientY;
    if (mouseX >= rect.left && mouseX <= rect.right && mouseY >= rect.top && mouseY <= rect.bottom) {
        // 如果事件日志已经是全屏模式，向上滚动可以关闭全屏
        if (eventLog.classList.contains('fullscreen') && e.deltaY < 0) {
            closeHistoryModal();
            e.preventDefault();
            return;
        }
        
        // 如果事件日志不是全屏模式，向下滚动可以打开全屏
        if (!eventLog.classList.contains('fullscreen') && e.deltaY > 0) {
            showHistoryModal();
            e.preventDefault();
            return;
        }
        
        // 否则，调整缩放比例
        eventLogWheelDeltaSum += e.deltaY;
        if (eventLogWheelDeltaSum <= -eventLogWheelThreshold) {
            eventLogTargetScale = Math.min(eventLogMaxScale, eventLogTargetScale + eventLogStep);
            eventLogWheelDeltaSum = 0;
        } else if (eventLogWheelDeltaSum >= eventLogWheelThreshold) {
            eventLogTargetScale = Math.max(eventLogMinScale, eventLogTargetScale - eventLogStep);
            eventLogWheelDeltaSum = 0;
        }
        e.preventDefault();
    }
    // 在其他区域滚动滑轮不会触发任何效果
}, { passive: false });

// ========== 终端功能实现 ==========
function addTerminalLine(text, className = '') {
    const output = document.getElementById('terminal-output');
    const line = document.createElement('div');
    line.className = `terminal-line ${className}`;
    line.innerHTML = text;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
}

function executeCommand(command) {
    const trimmedCommand = command.trim();
    terminalHistory.push(trimmedCommand);
    
    // 显示用户输入的命令
    addTerminalLine(`root@cyberworld:~# ${trimmedCommand}`);
    
    if (trimmedCommand === './start.sh') {
        // 触发第二阶段
        phase2Triggered = true;
        currentStage = 2;
        addTerminalLine('Initializing Phase 2 Protocol...', 'terminal-success');
        addTerminalLine('Loading attack vectors...', 'terminal-success');
        addTerminalLine('Activating red infiltration systems...', 'terminal-success');
        addTerminalLine('Phase 2: Red Infiltration - ACTIVE', 'terminal-success');
        addTerminalLine('Launching hacker tool windows...', 'terminal-success');
        addTerminalLine('Type \'./def.sh\' to initiate Phase 3 defense protocol', 'terminal-success');
        
        // 显示黑客工具窗口
        showHackerTools();
        
        // 记录事件
        pushEventLog(`<li class="phase-change">⚡ <b>SYSTEM</b> <span>Phase 2 Manually Triggered via Terminal</span></li>`);
        
        // 立即启动一些攻击来展示效果
        setTimeout(() => {
            for (let i = 0; i < 3; i++) {
                setTimeout(() => launchAttack(), i * 500);
            }
        }, 1000);
        
    } else if (trimmedCommand === './def.sh') {
        if (!phase2Triggered) {
            addTerminalLine('Error: Phase 2 must be active before initiating defense protocol', 'terminal-error');
            addTerminalLine('Run \'./start.sh\' first to activate Phase 2', 'terminal-error');
        } else if (phase3Triggered) {
            addTerminalLine('Phase 3 defense protocol is already active', 'terminal-error');
        } else {
            // 触发第三阶段
            phase3Triggered = true;
            currentStage = 3;
            phase3StartTime = Date.now();
            addTerminalLine('Initializing Phase 3 Defense Protocol...', 'terminal-success');
            addTerminalLine('Loading blue counterattack systems...', 'terminal-success');
            addTerminalLine('Activating defense nodes...', 'terminal-success');
            addTerminalLine('Phase 3: Blue Counterattack - ACTIVE', 'terminal-success');
            addTerminalLine('Defense protocol will auto-advance to Phase 4 in 30 seconds', 'terminal-success');
            addTerminalLine('Shutting down hacker tools...', 'terminal-success');
            
            // 隐藏黑客工具窗口
            hideHackerTools();
            
            // 记录事件
            pushEventLog(`<li class="phase-change">🛡️ <b>SYSTEM</b> <span>Phase 3 Manually Triggered via Terminal</span></li>`);
            
            // 立即启动一些防御来展示效果
            setTimeout(() => {
                for (let i = 0; i < 3; i++) {
                    setTimeout(() => activateDefense(), i * 500);
                }
            }, 1000);
        }
        
    } else if (trimmedCommand === 'help' || trimmedCommand === '--help') {
        addTerminalLine('Available commands:');
        addTerminalLine('  ./start.sh    - Initiate Phase 2 protocol');
        addTerminalLine('  ./def.sh      - Initiate Phase 3 defense protocol');
        addTerminalLine('  help          - Show this help message');
        addTerminalLine('  clear         - Clear terminal output');
        addTerminalLine('  status        - Show system status');
        
    } else if (trimmedCommand === 'clear') {
        document.getElementById('terminal-output').innerHTML = '';
        addTerminalLine('Welcome to CyberWorld Defense System v2.1');
        addTerminalLine('Type \'./start.sh\' to initiate Phase 2 protocol');
        addTerminalLine('---');
        
    } else if (trimmedCommand === 'status') {
        addTerminalLine('=== SYSTEM STATUS ===');
        addTerminalLine(`Phase 2 Status: ${phase2Triggered ? 'ACTIVE' : 'STANDBY'}`);
        addTerminalLine(`Active Flows: ${normalFlows.length}`);
        addTerminalLine(`Active Attacks: ${attacks.length}`);
        addTerminalLine(`Defense Nodes: ${defenses.length}`);
        addTerminalLine(`System Uptime: ${Math.floor((Date.now() - startTime) / 1000)}s`);
        
    } else if (trimmedCommand === '') {
        // 空命令，不做任何事
        
    } else {
        // 未知命令
        addTerminalLine(`bash: ${trimmedCommand}: command not found`, 'terminal-error');
        addTerminalLine('Permission denied: Unauthorized command execution', 'terminal-error');
    }
}

// 终端事件监听器
document.addEventListener('DOMContentLoaded', function() {
    const terminalInput = document.getElementById('terminal-input');
    const terminalMinimize = document.getElementById('terminal-minimize');
    const terminal = document.getElementById('terminal');
    
    // 处理回车键
    terminalInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            const command = this.value;
            executeCommand(command);
            this.value = '';
        }
    });
    
    // 终端最小化/还原
    terminalMinimize.addEventListener('click', function() {
        terminal.classList.toggle('minimized');
        this.textContent = terminal.classList.contains('minimized') ? '□' : '_';
    });
    
    // 点击终端区域时聚焦输入框
    terminal.addEventListener('click', function() {
        if (!terminal.classList.contains('minimized')) {
            terminalInput.focus();
        }
    });
    
    // 终端拖拽功能
    let isDragging = false;
    let dragOffset = { x: 0, y: 0 };
    
    // 鼠标按下事件
    terminal.addEventListener('mousedown', function(e) {
        // 只有点击终端头部才能拖拽
        if (e.target.closest('.terminal-header') || e.target === terminal) {
            isDragging = true;
            const rect = terminal.getBoundingClientRect();
            dragOffset.x = e.clientX - rect.left;
            dragOffset.y = e.clientY - rect.top;
            terminal.style.transition = 'none'; // 拖拽时禁用过渡动画
            e.preventDefault();
        }
    });
    
    // 鼠标移动事件
    document.addEventListener('mousemove', function(e) {
        if (isDragging) {
            const newX = e.clientX - dragOffset.x;
            const newY = e.clientY - dragOffset.y;
            
            // 限制拖拽范围，确保终端不会被拖出屏幕
            const maxX = window.innerWidth - terminal.offsetWidth;
            const maxY = window.innerHeight - terminal.offsetHeight;
            
            const constrainedX = Math.max(0, Math.min(newX, maxX));
            const constrainedY = Math.max(0, Math.min(newY, maxY));
            
            terminal.style.left = constrainedX + 'px';
            terminal.style.top = constrainedY + 'px';
            terminal.style.bottom = 'auto'; // 清除bottom定位
        }
    });
    
    // 鼠标释放事件
    document.addEventListener('mouseup', function() {
        if (isDragging) {
            isDragging = false;
            terminal.style.transition = 'all 0.3s ease'; // 恢复过渡动画
        }
    });
});

// 主循环
function gameLoop() {
    // ========== 缩放和平移动画 =============
    const transitionSpeed = isZoomedIn ? 0.08 : 0.15; // 放大时更慢，缩小时更快
    currentScale += (targetScale - currentScale) * transitionSpeed;
    currentOffsetX += (targetOffsetX - currentOffsetX) * transitionSpeed;
    currentOffsetY += (targetOffsetY - currentOffsetY) * transitionSpeed;
    
    // 强制重置全局透明度，防止地图绘制后影响后续内容
    ctx.globalAlpha = 1;
    // 清空画布
    ctx.fillStyle = 'rgba(10, 15, 25, 0.1)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制背景（不受变换影响）
    drawStarField();
    
    // ========== 应用变换到所有游戏元素 =============
    ctx.save();
    ctx.translate(currentOffsetX, currentOffsetY);
    ctx.scale(currentScale, currentScale);
    
    // 绘制地图和所有游戏元素（都在同一变换上下文中）
    drawWorldMap();
    
    // 更新和绘制所有元素（蓝色流量、粒子、防御、爆炸）
    normalFlows = normalFlows.filter(flow => {
        flow.update();
        flow.draw();
        return !flow.isDead();
    });
    
    defenses = defenses.filter(defense => {
        defense.update();
        defense.draw();
        return !defense.isDead();
    });
    
    // 限制粒子数量
    while (particles.length > maxParticles) {
        particles.pop();
    }
    
    particles = particles.filter(particle => {
        particle.update();
        particle.draw();
        return !particle.isDead();
    });
    
    explosions = explosions.filter(explosion => {
        explosion.update();
        explosion.draw();
        return !explosion.isDead();
    });
    
    // 最后绘制红色攻击流量，确保在最上层
    attacks = attacks.filter(attack => {
        attack.update();
        attack.draw();
        return !attack.isDead();
    });
    
    // ========== 恢复变换 =============
    ctx.restore();
    
    // 更新区域
    Object.values(regions).forEach(region => region.update());
    
    // 检查碰撞
    if (frameCount % 3 === 0) {
        checkCollisions();
    }
    
    // 触发时间事件
    triggerTimeBasedEvents();
    
    // 更新UI
    updateUI();
    
    // ========== 左下角窗口缩放动画平滑过渡 ==========
    eventLogScale += (eventLogTargetScale - eventLogScale) * 0.18;
    eventLog.style.transform = `scale(${eventLogScale})`;
    eventLog.style.transformOrigin = 'left bottom';
    // ========== END =============
    
    frameCount++;
    // ========== 恢复状态 ==========
    ctx.restore();
    // ========== END =============
    requestAnimationFrame(gameLoop);
}

// 响应窗口大小变化
window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initializeRegions();
});

// 启动
init();
gameLoop();

// 确保城市搜索功能正常工作
window.addEventListener('load', function() {
    const citySearchInput = document.getElementById('city-search');
    if (citySearchInput) {
        console.log('Window loaded - City search input found');
        citySearchInput.addEventListener('input', function() {
            currentSearchCity = this.value.trim();
            console.log('Input event - Searching for city:', currentSearchCity);
            renderEventLog();
        });
        
        citySearchInput.addEventListener('keyup', function(e) {
            currentSearchCity = this.value.trim();
            console.log('Keyup event - Searching for city:', currentSearchCity);
            renderEventLog();
        });
    } else {
        console.error('Window loaded - City search input not found!');
    }
});

// ========== 黑客工具窗口功能 ==========

// 黑客工具窗口状态
let hackerToolsActive = false;
let hackerToolIntervals = [];

// 显示黑客工具窗口
function showHackerTools() {
    const container = document.getElementById('hacker-tools-container');
    container.classList.add('active');
    hackerToolsActive = true;
    
    // 启动各个工具的模拟输出
    startNmapSimulation();
    startSqlmapSimulation();
    startMsfSimulation();
    startDirbusterSimulation();
}

// 隐藏黑客工具窗口
function hideHackerTools() {
    const container = document.getElementById('hacker-tools-container');
    container.classList.remove('active');
    hackerToolsActive = false;
    
    // 停止所有工具的模拟输出
    hackerToolIntervals.forEach(interval => clearInterval(interval));
    hackerToolIntervals = [];
    
    // 清空所有输出
    document.getElementById('nmap-output').innerHTML = '';
    document.getElementById('sqlmap-output').innerHTML = '';
    document.getElementById('msf-output').innerHTML = '';
    document.getElementById('dirbuster-output').innerHTML = '';
}

// 添加黑客工具输出行
function addHackerLine(toolId, text, className = '') {
    const output = document.getElementById(toolId + '-output');
    const line = document.createElement('div');
    line.className = 'hacker-line ' + className;
    line.textContent = text;
    output.appendChild(line);
    
    // 自动滚动到底部
    output.scrollTop = output.scrollHeight;
    
    // 限制输出行数，避免内存占用过多
    const lines = output.children;
    if (lines.length > 100) {
        output.removeChild(lines[0]);
    }
}

// NMAP 扫描模拟
function startNmapSimulation() {
    const targets = [
        '192.168.1.1', '10.0.0.1', '172.16.0.1', '203.0.113.1',
        '198.51.100.1', '192.0.2.1', '203.0.113.254', '10.0.0.254'
    ];
    
    const ports = [21, 22, 23, 25, 53, 80, 110, 143, 443, 993, 995, 3389, 5432, 3306];
    
    addHackerLine('nmap', 'Starting Nmap 7.94 ( https://nmap.org )', 'info');
    addHackerLine('nmap', 'Initiating SYN Stealth Scan', 'info');
    
    let scanIndex = 0;
    const interval = setInterval(() => {
        if (!hackerToolsActive) return;
        
        const target = targets[Math.floor(Math.random() * targets.length)];
        const port = ports[Math.floor(Math.random() * ports.length)];
        const status = Math.random() > 0.7 ? 'open' : 'closed';
        const service = getServiceName(port);
        
        if (status === 'open') {
            addHackerLine('nmap', `${port}/tcp ${status} ${service}`, 'success');
            if (Math.random() > 0.8) {
                addHackerLine('nmap', `[!] Potential vulnerability detected on ${target}:${port}`, 'warning');
            }
        } else {
            addHackerLine('nmap', `${port}/tcp ${status}`, 'info');
        }
        
        scanIndex++;
        if (scanIndex % 10 === 0) {
            addHackerLine('nmap', `Scanning ${target}...`, 'info');
        }
        
        if (scanIndex % 25 === 0) {
            addHackerLine('nmap', `[+] Host ${target} appears to be up`, 'success');
        }
        
    }, 800 + Math.random() * 1200);
    
    hackerToolIntervals.push(interval);
}

// SQLMap 注入工具模拟
function startSqlmapSimulation() {
    const urls = [
        'http://target.com/login.php?id=1',
        'http://vulnerable-site.org/search.asp?q=test',
        'http://webapp.net/user.php?uid=123',
        'http://ecommerce.com/product.jsp?pid=456'
    ];
    
    addHackerLine('sqlmap', 'sqlmap/1.7.2#stable (http://sqlmap.org)', 'info');
    addHackerLine('sqlmap', '[*] starting @ ' + new Date().toLocaleTimeString(), 'info');
    
    let testIndex = 0;
    const interval = setInterval(() => {
        if (!hackerToolsActive) return;
        
        const url = urls[Math.floor(Math.random() * urls.length)];
        const tests = [
            'boolean-based blind',
            'time-based blind',
            'error-based',
            'UNION query',
            'stacked queries'
        ];
        
        const test = tests[Math.floor(Math.random() * tests.length)];
        
        if (Math.random() > 0.6) {
            addHackerLine('sqlmap', `[INFO] testing '${test}'`, 'info');
            if (Math.random() > 0.7) {
                addHackerLine('sqlmap', `[+] ${url} is vulnerable to ${test} injection`, 'critical');
                addHackerLine('sqlmap', '[+] retrieving database names...', 'success');
            } else {
                addHackerLine('sqlmap', `[-] ${test} not exploitable`, 'warning');
            }
        } else {
            addHackerLine('sqlmap', `[INFO] testing connection to target URL`, 'info');
            addHackerLine('sqlmap', `[INFO] checking if the target is protected by WAF/IPS`, 'info');
        }
        
        testIndex++;
        if (testIndex % 8 === 0) {
            addHackerLine('sqlmap', '[INFO] fetching database names', 'success');
            addHackerLine('sqlmap', 'available databases [3]:', 'success');
            addHackerLine('sqlmap', '[*] information_schema', 'success');
            addHackerLine('sqlmap', '[*] mysql', 'success');
            addHackerLine('sqlmap', '[*] webapp_db', 'success');
        }
        
    }, 1500 + Math.random() * 2000);
    
    hackerToolIntervals.push(interval);
}

// Metasploit 框架模拟
function startMsfSimulation() {
    const exploits = [
        'exploit/windows/smb/ms17_010_eternalblue',
        'exploit/multi/http/struts2_content_type_ognl',
        'exploit/linux/http/apache_mod_cgi_bash_env_exec',
        'exploit/windows/http/rejetto_hfs_exec'
    ];
    
    const payloads = [
        'windows/x64/meterpreter/reverse_tcp',
        'linux/x86/meterpreter/reverse_tcp',
        'generic/shell_reverse_tcp'
    ];
    
    addHackerLine('msf', '       =[ metasploit v6.3.25-dev                          ]', 'info');
    addHackerLine('msf', '+ -- --=[ 2328 exploits - 1218 auxiliary - 413 post       ]', 'info');
    addHackerLine('msf', '+ -- --=[ 1392 payloads - 46 encoders - 11 nops            ]', 'info');
    addHackerLine('msf', 'msf6 > ', 'info');
    
    let cmdIndex = 0;
    const interval = setInterval(() => {
        if (!hackerToolsActive) return;
        
        const exploit = exploits[Math.floor(Math.random() * exploits.length)];
        const payload = payloads[Math.floor(Math.random() * payloads.length)];
        
        if (Math.random() > 0.5) {
            addHackerLine('msf', `msf6 > use ${exploit}`, 'info');
            addHackerLine('msf', `msf6 exploit(${exploit.split('/').pop()}) > set RHOSTS 192.168.1.${Math.floor(Math.random() * 254 + 1)}`, 'info');
            addHackerLine('msf', `msf6 exploit(${exploit.split('/').pop()}) > set PAYLOAD ${payload}`, 'info');
            
            if (Math.random() > 0.6) {
                addHackerLine('msf', `msf6 exploit(${exploit.split('/').pop()}) > exploit`, 'warning');
                addHackerLine('msf', '[*] Started reverse TCP handler on 192.168.1.100:4444', 'success');
                addHackerLine('msf', '[+] Target appears to be vulnerable...', 'success');
                if (Math.random() > 0.7) {
                    addHackerLine('msf', '[*] Sending stage (175174 bytes) to target', 'success');
                    addHackerLine('msf', '[*] Meterpreter session 1 opened', 'critical');
                    addHackerLine('msf', 'meterpreter > sysinfo', 'critical');
                }
            } else {
                addHackerLine('msf', '[-] Exploit failed: target not vulnerable', 'error');
            }
        } else {
            const commands = ['search ms17-010', 'show options', 'sessions -l', 'db_status'];
            const cmd = commands[Math.floor(Math.random() * commands.length)];
            addHackerLine('msf', `msf6 > ${cmd}`, 'info');
        }
        
        cmdIndex++;
        
    }, 2000 + Math.random() * 3000);
    
    hackerToolIntervals.push(interval);
}

// 目录爆破工具模拟
function startDirbusterSimulation() {
    const directories = [
        '/admin', '/login', '/wp-admin', '/phpmyadmin', '/backup',
        '/config', '/uploads', '/images', '/css', '/js', '/api',
        '/dashboard', '/panel', '/control', '/manager', '/test'
    ];
    
    const files = [
        'index.php', 'login.php', 'admin.php', 'config.php', 'backup.sql',
        'robots.txt', '.htaccess', 'web.config', 'sitemap.xml'
    ];
    
    addHackerLine('dirbuster', 'DirBuster 1.0-RC1 - Web Application Brute Forcer', 'info');
    addHackerLine('dirbuster', 'Target: http://target.com/', 'info');
    addHackerLine('dirbuster', 'Starting directory enumeration...', 'info');
    
    let scanCount = 0;
    const interval = setInterval(() => {
        if (!hackerToolsActive) return;
        
        if (Math.random() > 0.5) {
            const dir = directories[Math.floor(Math.random() * directories.length)];
            const status = Math.random() > 0.7 ? 200 : (Math.random() > 0.5 ? 403 : 404);
            
            if (status === 200) {
                addHackerLine('dirbuster', `[+] Found: ${dir}/ (Status: ${status})`, 'success');
                if (Math.random() > 0.8) {
                    addHackerLine('dirbuster', `[!] Interesting directory: ${dir}/`, 'warning');
                }
            } else if (status === 403) {
                addHackerLine('dirbuster', `[!] Forbidden: ${dir}/ (Status: ${status})`, 'warning');
            } else {
                addHackerLine('dirbuster', `[-] Not found: ${dir}/ (Status: ${status})`, 'info');
            }
        } else {
            const file = files[Math.floor(Math.random() * files.length)];
            const status = Math.random() > 0.8 ? 200 : 404;
            
            if (status === 200) {
                addHackerLine('dirbuster', `[+] Found file: /${file} (Status: ${status})`, 'success');
                if (file.includes('config') || file.includes('backup')) {
                    addHackerLine('dirbuster', `[!] Sensitive file detected: /${file}`, 'critical');
                }
            } else {
                addHackerLine('dirbuster', `[-] File not found: /${file} (Status: ${status})`, 'info');
            }
        }
        
        scanCount++;
        if (scanCount % 20 === 0) {
            addHackerLine('dirbuster', `[INFO] Scanned ${scanCount} paths...`, 'info');
        }
        
    }, 600 + Math.random() * 800);
    
    hackerToolIntervals.push(interval);
}

// 获取服务名称
function getServiceName(port) {
    const services = {
        21: 'ftp',
        22: 'ssh',
        23: 'telnet',
        25: 'smtp',
        53: 'domain',
        80: 'http',
        110: 'pop3',
        143: 'imap',
        443: 'https',
        993: 'imaps',
        995: 'pop3s',
        3389: 'ms-wbt-server',
        5432: 'postgresql',
        3306: 'mysql'
    };
    return services[port] || 'unknown';
}