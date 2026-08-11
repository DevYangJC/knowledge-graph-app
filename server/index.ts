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

// LangGraph 知识图谱种子数据
const LANGGRAPH_BOARD: Board = {
  id: 'langgraph-kg',
  name: 'LangGraph 知识图谱',
  topic: 'LangGraph',
  subtitle: '26 概念 · 6 能力域',
  domains: [
    '核心抽象',
    '状态管理',
    '图的控制流',
    '编译与执行',
    '持久化与记忆',
    '多Agent架构'
  ],
  expandedDomains: [
    '核心抽象',
    '状态管理',
    '图的控制流',
    '编译与执行',
    '持久化与记忆',
    '多Agent架构'
  ],
  nodes: [
    // ===== 核心抽象 =====
    {
      id: 'lg-stategraph',
      title: 'StateGraph 状态图',
      domain: '核心抽象',
      one_liner: 'LangGraph 核心图类，以状态机为模型的有向图编排，节点接收状态并返回更新',
      stage: 'stage-1',
      iconName: 'tree'
    },
    {
      id: 'lg-node',
      title: 'Node 节点',
      domain: '核心抽象',
      parentId: 'lg-stategraph',
      one_liner: '图中的执行单元，每个节点是一个函数或 Runnable，接收当前 State 并返回部分状态更新',
      stage: 'stage-1',
      iconName: 'cpu'
    },
    {
      id: 'lg-edge',
      title: 'Edge 边',
      domain: '核心抽象',
      parentId: 'lg-stategraph',
      one_liner: '节点间的连接，定义状态从源节点到目标节点的流转路径',
      stage: 'stage-1',
      iconName: 'shuffle'
    },
    {
      id: 'lg-state',
      title: 'State 状态',
      domain: '核心抽象',
      parentId: 'lg-stategraph',
      one_liner: '在图中流转的结构化数据，通过 TypedDict 或 Pydantic 定义，节点读写并更新它',
      stage: 'stage-1',
      iconName: 'queue'
    },
    {
      id: 'lg-messages-state',
      title: 'MessagesState 消息状态',
      domain: '核心抽象',
      parentId: 'lg-state',
      one_liner: '内置预定义状态，包含 messages 列表字段并默认使用 add_messages 追加 Reducer',
      stage: 'stage-2',
      iconName: 'queue'
    },

    // ===== 状态管理 =====
    {
      id: 'lg-typeddict',
      title: 'TypedDict 类型字典',
      domain: '状态管理',
      one_liner: 'Python typing 模块的类型化字典，用于声明 State 的字段结构，配合 Annotated 添加 Reducer',
      stage: 'stage-1',
      iconName: 'layers'
    },
    {
      id: 'lg-annotations',
      title: 'Annotations 类型标注',
      domain: '状态管理',
      parentId: 'lg-typeddict',
      one_liner: 'LangGraph 的 Annotated 类型标注，为 State 字段附加 Reducer 函数以定义合并策略',
      stage: 'stage-2',
      iconName: 'star'
    },
    {
      id: 'lg-reducers',
      title: 'Reducers 归约器',
      domain: '状态管理',
      parentId: 'lg-annotations',
      one_liner: '定义状态字段如何被合并的函数，如 add_messages 追加消息、operator.add 列表拼接',
      stage: 'stage-2',
      iconName: 'shuffle'
    },
    {
      id: 'lg-channels',
      title: 'Channels 通道',
      domain: '状态管理',
      parentId: 'lg-typeddict',
      one_liner: 'LangGraph 底层状态通信抽象，每个 State 字段对应一个通道，由 Reducer 驱动更新',
      stage: 'stage-2',
      iconName: 'queue'
    },

    // ===== 图的控制流 =====
    {
      id: 'lg-conditional-edges',
      title: 'Conditional Edges 条件边',
      domain: '图的控制流',
      one_liner: '根据当前 State 动态路由到不同目标节点，是 Agent 决策分支与循环的核心机制',
      stage: 'stage-2',
      iconName: 'shuffle'
    },
    {
      id: 'lg-loops',
      title: 'Loops 循环',
      domain: '图的控制流',
      parentId: 'lg-conditional-edges',
      one_liner: '通过边回环让图在节点间反复流转，实现 ReAct 思考-行动-观察等迭代推理循环',
      stage: 'stage-2',
      iconName: 'tree'
    },
    {
      id: 'lg-send-api',
      title: 'Send API 并发分发',
      domain: '图的控制流',
      one_liner: '向节点动态分发多个独立输入，实现 Map-Reduce 风格的并行扇出计算',
      stage: 'stage-2',
      iconName: 'compass'
    },
    {
      id: 'lg-command',
      title: 'Command 指令对象',
      domain: '图的控制流',
      parentId: 'lg-conditional-edges',
      one_liner: '节点返回的指令对象，声明状态更新与下一步路由，替代单纯返回状态的写法',
      stage: 'stage-2',
      iconName: 'star'
    },
    {
      id: 'lg-entry-exit-points',
      title: 'Entry/Exit Points 出入口',
      domain: '图的控制流',
      one_liner: 'START 与 END 两个特殊节点，分别标记图的执行起点与正常终止终点',
      stage: 'stage-1',
      iconName: 'compass'
    },

    // ===== 编译与执行 =====
    {
      id: 'lg-compile',
      title: 'Compile 编译',
      domain: '编译与执行',
      one_liner: '将 StateGraph 连同 Checkpointer 等配置编译为可执行的 CompiledGraph 实例',
      stage: 'stage-1',
      iconName: 'cpu'
    },
    {
      id: 'lg-checkpointer',
      title: 'Checkpointer 检查点',
      domain: '编译与执行',
      parentId: 'lg-compile',
      one_liner: '在每一步执行后持久化状态快照，支持错误恢复、时间旅行回溯与线程隔离',
      stage: 'stage-2',
      iconName: 'folder'
    },
    {
      id: 'lg-interrupt',
      title: 'Interrupt 中断',
      domain: '编译与执行',
      parentId: 'lg-checkpointer',
      one_liner: '在节点执行前后暂停图运行，将控制权交还外部以等待人工输入或异步信号',
      stage: 'stage-2',
      iconName: 'alert'
    },
    {
      id: 'lg-streaming',
      title: 'Streaming 流式输出',
      domain: '编译与执行',
      parentId: 'lg-compile',
      one_liner: '逐节点流式输出中间状态与 token，支持 stream 与 astream 异步迭代接口',
      stage: 'stage-2',
      iconName: 'shuffle'
    },

    // ===== 持久化与记忆 =====
    {
      id: 'lg-memory-checkpointer',
      title: 'MemorySaver 内存检查点',
      domain: '持久化与记忆',
      one_liner: '基于内存的轻量检查点存储，进程重启即丢失，适合开发调试与原型验证',
      stage: 'stage-1',
      iconName: 'folder'
    },
    {
      id: 'lg-sqlite-checkpointer',
      title: 'SqliteSaver SQLite 检查点',
      domain: '持久化与记忆',
      parentId: 'lg-memory-checkpointer',
      one_liner: '基于 SQLite 的持久化检查点存储，单机生产场景下平衡性能与可靠性',
      stage: 'stage-2',
      iconName: 'server'
    },
    {
      id: 'lg-postgres-checkpointer',
      title: 'PostgresSaver Postgres 检查点',
      domain: '持久化与记忆',
      parentId: 'lg-memory-checkpointer',
      one_liner: '基于 Postgres 的分布式检查点存储，支持多实例共享与高并发生产部署',
      stage: 'stage-2',
      iconName: 'server'
    },
    {
      id: 'lg-human-in-the-loop',
      title: 'Human-in-the-Loop 人机协同',
      domain: '持久化与记忆',
      one_liner: '在关键节点暂停等待人工审核、确认或修改，结合 Interrupt 与 Checkpointer 实现',
      stage: 'stage-2',
      iconName: 'alert'
    },

    // ===== 多Agent架构 =====
    {
      id: 'lg-supervisor',
      title: 'Supervisor 主管架构',
      domain: '多Agent架构',
      one_liner: '中心主管 Agent 统一调度多个子 Agent，由主管决定下一步调用谁并聚合结果',
      stage: 'stage-2',
      iconName: 'cpu'
    },
    {
      id: 'lg-hierarchical',
      title: 'Hierarchical 层级架构',
      domain: '多Agent架构',
      parentId: 'lg-supervisor',
      one_liner: '多级主管嵌套的树形 Agent 编排，每个层级的主管管理其下属子 Agent',
      stage: 'stage-2',
      iconName: 'tree'
    },
    {
      id: 'lg-swarm',
      title: 'Swarm 群体架构',
      domain: '多Agent架构',
      parentId: 'lg-supervisor',
      one_liner: 'Agent 间直接传递控制权的去中心化架构，由当前 Agent 决定下一个接管者',
      stage: 'stage-2',
      iconName: 'grid'
    },
    {
      id: 'lg-subgraphs',
      title: 'Subgraphs 子图',
      domain: '多Agent架构',
      parentId: 'lg-supervisor',
      one_liner: '将复杂图封装为可复用的子图节点，支持嵌套组合与状态映射隔离',
      stage: 'stage-2',
      iconName: 'layers'
    }
  ],
  edges: [
    // 核心抽象内部与对外依赖
    { id: 'lg-edge-sg-typeddict', fromNodeId: 'lg-stategraph', toNodeId: 'lg-typeddict', relationType: 'depends_on' },
    { id: 'lg-edge-sg-node', fromNodeId: 'lg-stategraph', toNodeId: 'lg-node', relationType: 'depends_on' },
    { id: 'lg-edge-sg-edge', fromNodeId: 'lg-stategraph', toNodeId: 'lg-edge', relationType: 'depends_on' },
    { id: 'lg-edge-sg-entry', fromNodeId: 'lg-stategraph', toNodeId: 'lg-entry-exit-points', relationType: 'depends_on' },
    { id: 'lg-edge-node-state', fromNodeId: 'lg-node', toNodeId: 'lg-state', relationType: 'calls' },
    { id: 'lg-edge-node-reducers', fromNodeId: 'lg-node', toNodeId: 'lg-reducers', relationType: 'depends_on' },
    { id: 'lg-edge-msg-annot', fromNodeId: 'lg-messages-state', toNodeId: 'lg-annotations', relationType: 'implements' },
    { id: 'lg-edge-msg-reducers', fromNodeId: 'lg-messages-state', toNodeId: 'lg-reducers', relationType: 'implements' },
    { id: 'lg-edge-annot-reducers', fromNodeId: 'lg-annotations', toNodeId: 'lg-reducers', relationType: 'depends_on' },
    { id: 'lg-edge-state-channels', fromNodeId: 'lg-state', toNodeId: 'lg-channels', relationType: 'depends_on' },

    // 图的控制流
    { id: 'lg-edge-cond-edge', fromNodeId: 'lg-conditional-edges', toNodeId: 'lg-edge', relationType: 'implements' },
    { id: 'lg-edge-loops-cond', fromNodeId: 'lg-loops', toNodeId: 'lg-conditional-edges', relationType: 'related' },
    { id: 'lg-edge-send-node', fromNodeId: 'lg-send-api', toNodeId: 'lg-node', relationType: 'calls' },
    { id: 'lg-edge-command-cond', fromNodeId: 'lg-command', toNodeId: 'lg-conditional-edges', relationType: 'implements' },

    // 编译与执行
    { id: 'lg-edge-compile-ckpt', fromNodeId: 'lg-compile', toNodeId: 'lg-checkpointer', relationType: 'depends_on' },
    { id: 'lg-edge-ckpt-interrupt', fromNodeId: 'lg-checkpointer', toNodeId: 'lg-interrupt', relationType: 'calls' },
    { id: 'lg-edge-stream-compile', fromNodeId: 'lg-streaming', toNodeId: 'lg-compile', relationType: 'depends_on' },

    // 持久化与记忆
    { id: 'lg-edge-mem-ckpt', fromNodeId: 'lg-memory-checkpointer', toNodeId: 'lg-checkpointer', relationType: 'implements' },
    { id: 'lg-edge-sqlite-ckpt', fromNodeId: 'lg-sqlite-checkpointer', toNodeId: 'lg-checkpointer', relationType: 'implements' },
    { id: 'lg-edge-pg-ckpt', fromNodeId: 'lg-postgres-checkpointer', toNodeId: 'lg-checkpointer', relationType: 'implements' },
    { id: 'lg-edge-hitl-interrupt', fromNodeId: 'lg-human-in-the-loop', toNodeId: 'lg-interrupt', relationType: 'depends_on' },
    { id: 'lg-edge-hitl-ckpt', fromNodeId: 'lg-human-in-the-loop', toNodeId: 'lg-checkpointer', relationType: 'depends_on' },

    // 多Agent架构
    { id: 'lg-edge-supervisor-sg', fromNodeId: 'lg-supervisor', toNodeId: 'lg-stategraph', relationType: 'implements' },
    { id: 'lg-edge-hier-supervisor', fromNodeId: 'lg-hierarchical', toNodeId: 'lg-supervisor', relationType: 'depends_on' },
    { id: 'lg-edge-swarm-sg', fromNodeId: 'lg-swarm', toNodeId: 'lg-stategraph', relationType: 'implements' },
    { id: 'lg-edge-subgraphs-sg', fromNodeId: 'lg-subgraphs', toNodeId: 'lg-stategraph', relationType: 'implements' },
    { id: 'lg-edge-subgraphs-hier', fromNodeId: 'lg-subgraphs', toNodeId: 'lg-hierarchical', relationType: 'related' }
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

// Seed LangGraph knowledge graph board if not already present
function ensureLangGraphBoard() {
  const existing = getBoardById('langgraph-kg');
  if (!existing) {
    console.log('[Database] Seed LangGraph knowledge graph board into SQLite database');
    saveBoard(LANGGRAPH_BOARD);
  }
}
ensureLangGraphBoard();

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
