import express, { Request, Response } from 'express';
import cors from 'cors';
import {
  db,
  getAllBoardSummaries,
  getBoardById,
  saveBoard,
  deleteBoardById
} from './db.js';
import { runMigrationIfNeeded } from './migrate.js';
import {
  CreateBoardDTOSchema,
  BoardSchema,
  Board
} from '../src/types/graph.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Run migration on server startup
runMigrationIfNeeded();

// Default seed board (LangChain 核心知识图谱)
const DEFAULT_BOARD: Board = {
  id: 'default-gbrain',
  name: 'LangChain 核心知识图谱',
  topic: 'LangChain',
  subtitle: '23 概念 · 6 能力域',
  domains: [
    '基础组件',
    '提示词与解析器',
    '链与编排',
    '记忆与上下文',
    '检索与向量库',
    'Agent与工具'
  ],
  expandedDomains: [
    '基础组件',
    '提示词与解析器',
    '链与编测',
    '记忆与上下文',
    '检索与向量库',
    'Agent与工具'
  ],
  nodes: [
    {
      id: 'chat-models',
      title: 'ChatModels 对话模型',
      domain: '基础组件',
      one_liner: 'LangChain 核心对话模型抽象，支持 ChatOpenAI, Ollama, Anthropic 等多厂商大模型统一调用',
      stage: 'stage-1',
      iconName: 'cpu'
    },
    {
      id: 'embedding-models',
      title: 'Embeddings 向量模型',
      domain: '基础组件',
      one_liner: '将文本切片转化为高维浮算向量，支持 OpenAIEmbeddings 与 HuggingFace 本地嵌入模型',
      stage: 'stage-1',
      iconName: 'search'
    },
    {
      id: 'schema-messages',
      title: 'Message 消息规范',
      domain: '基础组件',
      one_liner: '统一多轮对话消息类型，包含 SystemMessage, HumanMessage, AIMessage, FunctionMessage',
      stage: 'stage-1',
      iconName: 'queue'
    },
    {
      id: 'llm-base',
      title: 'LLMs 基础大模型',
      domain: '基础组件',
      one_liner: '接收纯文本字符串 Prompt 输入并返回纯文本补全结果的传统大语言模型封装',
      stage: 'stage-1',
      iconName: 'cpu'
    },
    {
      id: 'prompt-templates',
      title: 'PromptTemplate 提示词模板',
      domain: '提示词与解析器',
      one_liner: '支持动态变量插值的文本提示词构建模板，实现 Prompt 结构化解耦与复用',
      stage: 'stage-1',
      iconName: 'layers'
    },
    {
      id: 'chat-prompt-template',
      title: 'ChatPromptTemplate 对话模板',
      domain: '提示词与解析器',
      one_liner: '专门用于多轮对话场景的组合式提示词模板，支持 System/Human/AI 消息列表拼接',
      stage: 'stage-1',
      parentId: 'prompt-templates',
      iconName: 'layers'
    },
    {
      id: 'output-parsers',
      title: 'OutputParsers 输出解析器',
      domain: '提示词与解析器',
      one_liner: '将 LLM 生成的原始字符串解析为结构化 JSON、Pydantic 对象或纯字符串',
      stage: 'stage-1',
      iconName: 'grid'
    },
    {
      id: 'pydantic-output-parser',
      title: 'PydanticOutputParser 强类型解析',
      domain: '提示词与解析器',
      one_liner: '利用 Python Pydantic Schema 自动生成 Format Instructions 并校验 LLM 输出',
      stage: 'stage-2',
      parentId: 'output-parsers',
      iconName: 'grid'
    },
    {
      id: 'lcel-core',
      title: 'LCEL 表达式语言',
      domain: '链与编排',
      one_liner: 'LangChain Expression Language，基于 | 管道符构建可复用、声明式的链式调用 (Prompt | LLM | Parser)',
      stage: 'stage-2',
      iconName: 'shuffle'
    },
    {
      id: 'runnable-interface',
      title: 'Runnable 统一接口',
      domain: '链与编排',
      one_liner: 'LCEL 核心协议，所有组件继承 Runnable 接口，统一获得 invoke, stream, batch, ainvoke 异步流式能力',
      stage: 'stage-2',
      parentId: 'lcel-core',
      iconName: 'shuffle'
    },
    {
      id: 'runnable-passthrough',
      title: 'RunnablePassthrough 管道透传',
      domain: '链与编排',
      one_liner: '在 LCEL 链式管道中原样透传输入数据或通过 assign() 增量追加上下文键值对',
      stage: 'stage-2',
      parentId: 'lcel-core',
      iconName: 'shuffle'
    },
    {
      id: 'runnable-parallel',
      title: 'RunnableParallel 并行分支',
      domain: '链与编排',
      one_liner: '并发执行多个独立的 Runnable 分支链路，并将各个分支的输出自动合并为字典结果',
      stage: 'stage-2',
      parentId: 'lcel-core',
      iconName: 'shuffle'
    },
    {
      id: 'chat-message-history',
      title: 'ChatMessageHistory 历史记录',
      domain: '记忆与上下文',
      one_liner: '基础会话记忆存储组件，将 Human 与 AI 的历史交互按顺序保存在内存或 Redis/Postgres',
      stage: 'stage-1',
      iconName: 'folder'
    },
    {
      id: 'conversation-buffer-memory',
      title: 'ConversationBufferMemory 缓冲记忆',
      domain: '记忆与上下文',
      one_liner: '将所有历史对话记录完整原样注入到下一次 LLM 请求 Prompt 中的标准记忆模式',
      stage: 'stage-1',
      parentId: 'chat-message-history',
      iconName: 'folder'
    },
    {
      id: 'conversation-summary-memory',
      title: 'ConversationSummaryMemory 摘要记忆',
      domain: '记忆与上下文',
      one_liner: '利用大语言模型对超长历史会话进行离线增量摘要，突破 Context Window 长度限制',
      stage: 'stage-2',
      parentId: 'chat-message-history',
      iconName: 'folder'
    },
    {
      id: 'document-loader',
      title: 'DocumentLoader 文档加载器',
      domain: '检索与向量库',
      one_liner: '支持 PDF, Docx, Markdown, Directory 等 100+ 种异构数据源解析为标准 Document 对象',
      stage: 'stage-1',
      iconName: 'folder'
    },
    {
      id: 'text-splitter',
      title: 'TextSplitter 文本切分器',
      domain: '检索与向量库',
      one_liner: '依据 Chunk Size 与 Overlap 递归将长文档切分为语义连断的短段落 (RecursiveCharacterTextSplitter)',
      stage: 'stage-1',
      parentId: 'document-loader',
      iconName: 'layers'
    },
    {
      id: 'vector-stores',
      title: 'VectorStores 向量数据库',
      domain: '检索与向量库',
      one_liner: '提供向量存储与 HNSW 近似最近邻检索，集成 Chroma, FAISS, Pinecone, Qdrant',
      stage: 'stage-1',
      iconName: 'server'
    },
    {
      id: 'retriever-interface',
      title: 'Retriever 检索器接口',
      domain: '检索与向量库',
      one_liner: '统一检索接口，支持 MMR 最大边际相关性去重、MultiQuery 多查询扩展与 Contextual Compression',
      stage: 'stage-2',
      parentId: 'vector-stores',
      iconName: 'search'
    },
    {
      id: 'rag-pipeline',
      title: 'RAG 检索增强生成管线',
      domain: '检索与向量库',
      one_liner: '融合 DocumentLoader + TextSplitter + VectorStore + Retriever + LCEL 的企业级问答管线',
      stage: 'stage-2',
      iconName: 'compass'
    },
    {
      id: 'tool-decorator',
      title: '@tool 工具装饰器',
      domain: 'Agent与工具',
      one_liner: '使用 Python @tool 装饰器将自定义函数声明为 AI 可调用的工具，并自动提取 Docstring 作为 Schema',
      stage: 'stage-1',
      iconName: 'star'
    },
    {
      id: 'agent-executor',
      title: 'AgentExecutor 智能体执行引擎',
      domain: 'Agent与工具',
      one_liner: '基于 Thought-Action-Observation (ReAct 范式) 循环驱动 LLM 自主选择并调用工具完成任务',
      stage: 'stage-2',
      iconName: 'cpu'
    },
    {
      id: 'langgraph-state',
      title: 'LangGraph 状态图框架',
      domain: 'Agent与工具',
      one_liner: 'LangChain 全新一代多 Agent 状态机编排引擎，支持循环图、State 状态持久化与人机协同 (Human-in-the-loop)',
      stage: 'stage-2',
      parentId: 'agent-executor',
      iconName: 'tree'
    }
  ],
  edges: [
    { id: 'edge-lcel-prompt', fromNodeId: 'lcel-core', toNodeId: 'prompt-templates', relationType: 'depends_on' },
    { id: 'edge-lcel-model', fromNodeId: 'lcel-core', toNodeId: 'chat-models', relationType: 'depends_on' },
    { id: 'edge-lcel-parser', fromNodeId: 'lcel-core', toNodeId: 'output-parsers', relationType: 'depends_on' },
    { id: 'edge-chatmodel-message', fromNodeId: 'chat-models', toNodeId: 'schema-messages', relationType: 'calls' },
    { id: 'edge-rag-loader', fromNodeId: 'rag-pipeline', toNodeId: 'document-loader', relationType: 'depends_on' },
    { id: 'edge-rag-splitter', fromNodeId: 'rag-pipeline', toNodeId: 'text-splitter', relationType: 'depends_on' },
    { id: 'edge-rag-vector', fromNodeId: 'rag-pipeline', toNodeId: 'vector-stores', relationType: 'calls' },
    { id: 'edge-rag-retriever', fromNodeId: 'rag-pipeline', toNodeId: 'retriever-interface', relationType: 'application' },
    { id: 'edge-vector-embed', fromNodeId: 'vector-stores', toNodeId: 'embedding-models', relationType: 'depends_on' },
    { id: 'edge-agent-tool', fromNodeId: 'agent-executor', toNodeId: 'tool-decorator', relationType: 'depends_on' },
    { id: 'edge-agent-lcel', fromNodeId: 'agent-executor', toNodeId: 'lcel-core', relationType: 'calls' },
    { id: 'edge-langgraph-agent', fromNodeId: 'langgraph-state', toNodeId: 'agent-executor', relationType: 'implements' },
    { id: 'edge-mem-history', fromNodeId: 'conversation-buffer-memory', toNodeId: 'chat-message-history', relationType: 'implements' }
  ],
  updatedAt: new Date().toISOString()
};

// Seed initial database if empty
function ensureSeedData() {
  const summaries = getAllBoardSummaries();
  if (summaries.length === 0) {
    console.log('[Database] Seed initial DEFAULT_BOARD into SQLite database');
    saveBoard(DEFAULT_BOARD);
  }
}
ensureSeedData();

// 1. 获取所有画板列表 (List all boards)
app.get('/api/boards', (_req: Request, res: Response) => {
  try {
    const list = getAllBoardSummaries();
    res.json(list);
  } catch (err) {
    console.error('Failed to fetch board list:', err);
    res.status(500).json({ error: 'Failed to fetch board list' });
  }
});

// 2. 获取指定画板详情 (Get board details)
app.get('/api/boards/:id', (req: Request, res: Response) => {
  try {
    const board = getBoardById(req.params.id);
    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }
    res.json(board);
  } catch (err) {
    console.error('Failed to get board:', err);
    res.status(500).json({ error: 'Failed to get board' });
  }
});

// 3. 新建画板 (Create new board with Zod validation)
app.post('/api/boards', (req: Request, res: Response) => {
  try {
    const parseResult = CreateBoardDTOSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: 'Invalid request payload',
        details: parseResult.error.format()
      });
    }

    const { name, topic, subtitle, domains } = parseResult.data;
    const newId = 'board-' + Date.now();
    const starterDomains = domains && domains.length ? domains : ['通用'];

    const newBoard: Board = {
      id: newId,
      name: name || '新建画板',
      topic: topic || '新知识主题',
      subtitle: subtitle || `0 概念 · ${starterDomains.length} 能力域`,
      domains: starterDomains,
      expandedDomains: starterDomains,
      nodes: [],
      edges: [],
      updatedAt: new Date().toISOString()
    };

    const saved = saveBoard(newBoard);
    res.status(201).json(saved);
  } catch (err) {
    console.error('Failed to create board:', err);
    res.status(500).json({ error: 'Failed to create board' });
  }
});

// 4. 保存/更新指定画板 (Update board with Zod validation)
app.put('/api/boards/:id', (req: Request, res: Response) => {
  try {
    const parseResult = BoardSchema.safeParse(req.body);
    if (!parseResult.success) {
      console.error('Board PUT validation error:', JSON.stringify(parseResult.error.format(), null, 2));
      return res.status(400).json({
        error: 'Invalid board payload',
        details: parseResult.error.format()
      });
    }

    const boardData = parseResult.data;
    const id = req.params.id;

    if (boardData.id !== id) {
      boardData.id = id;
    }

    const saved = saveBoard(boardData);
    res.json(saved);
  } catch (err) {
    console.error('Failed to update board:', err);
    res.status(500).json({ error: 'Failed to update board' });
  }
});

// 5. 删除画算 (Delete board)
app.delete('/api/boards/:id', (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    if (id === 'default-gbrain') {
      return res.status(400).json({ error: 'Cannot delete default board' });
    }

    const success = deleteBoardById(id);
    res.json({ success });
  } catch (err) {
    console.error('Failed to delete board:', err);
    res.status(500).json({ error: 'Failed to delete board' });
  }
});

app.listen(PORT, () => {
  console.log(`Backend REST API (SQLite) running at http://localhost:${PORT}`);
});
