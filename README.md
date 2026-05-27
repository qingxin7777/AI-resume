# AI 简历优化助手

AI 驱动的简历智能优化工作流。录入一次经历库，之后输入任意 JD，自动生成高匹配度简历。

## 功能概览

1. **经历库管理** — 录入教育、项目、实习、校园活动、技能证书等经历，AI 自动打标签
2. **JD 解析** — 输入职位描述，AI 自动提取岗位画像、技能要求、关键词
3. **智能匹配** — 向量相似度 + 标签重合度双重匹配，找出最相关的经历
4. **经历重写** — 按 STAR 法则重写经历，贴合 JD（严禁虚构）
5. **简历导出** — 支持 Markdown / JSON / 纯文本格式导出

## 技术栈

| 层级   | 技术                         |
| ------ | ---------------------------- |
| 后端   | Python FastAPI + SQLite + numpy |
| AI     | DeepSeek V4 Pro              |
| 前端   | Next.js 14 + TailwindCSS + Zustand |

## 快速开始

### 1. 环境要求

- Python 3.12+
- Node.js 18+
- DeepSeek API Key

### 2. 后端启动

```bash
cd backend

# 复制环境变量
cp .env.example .env
# 编辑 .env，填入你的 DEEPSEEK_API_KEY

# 安装依赖
pip install -r requirements.txt

# 启动服务 (http://localhost:8000)
uvicorn app.main:app --reload
```

### 3. 前端启动

```bash
cd frontend

# 复制环境变量
cp .env.example .env.local

# 安装依赖
npm install

# 启动开发服务器 (http://localhost:3000)
npm run dev
```

### 4. 使用流程

1. 打开 http://localhost:3000
2. 在「经历库」页面录入你的所有经历
3. 在「JD 管理」页面粘贴目标岗位的职位描述
4. 进入 JD 详情，点击「执行匹配」
5. 选择要包含的经历，点击「生成简历」
6. 在简历详情页预览并导出

## 项目结构

```
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI 入口
│   │   ├── config.py            # 配置管理
│   │   ├── database.py          # 数据库连接
│   │   ├── models/              # SQLAlchemy 模型
│   │   ├── schemas/             # Pydantic 校验
│   │   ├── routers/             # API 路由
│   │   ├── services/            # AI 服务编排
│   │   ├── prompts/             # Prompt 模板
│   │   └── vector_store/        # 向量存储（numpy）
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/                 # Next.js 页面
│   │   ├── components/          # 组件
│   │   ├── lib/                 # 工具库
│   │   ├── hooks/               # 自定义 hooks
│   │   └── store/               # 全局状态
│   └── package.json
└── README.md
```

## API 文档

启动后端后访问 http://localhost:8000/docs 查看 Swagger 文档。

### 主要接口

| 方法   | 路径                         | 说明           |
| ------ | ---------------------------- | -------------- |
| POST   | /api/experiences             | 创建经历       |
| GET    | /api/experiences             | 经历列表       |
| GET    | /api/experiences/{id}        | 经历详情       |
| POST   | /api/jobs                    | 创建 JD        |
| GET    | /api/jobs/{id}               | JD 详情        |
| POST   | /api/jobs/{id}/match         | 执行匹配       |
| GET    | /api/jobs/{id}/matches       | 匹配结果       |
| POST   | /api/resumes/generate        | 生成简历       |
| GET    | /api/resumes/{id}/export     | 导出简历       |
| GET    | /api/health                  | 健康检查       |
