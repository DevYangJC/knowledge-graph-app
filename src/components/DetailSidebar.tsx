import React, { useState } from 'react';
import { useGraphStore } from '../store/useGraphStore';
import { getDomainColor } from '../hooks/useGraphLayout';
import { Icon } from './Icons';
import { IconPicker } from './Modals/IconPicker';

interface ConceptLinkProps {
  id: string;
  relationTag?: string;
  onPick: (id: string) => void;
}

const ConceptLinkItem: React.FC<ConceptLinkProps> = ({ id, relationTag, onPick }) => {
  const { currentBoard } = useGraphStore();
  const targetNode = currentBoard?.nodes.find((n) => n.id === id);

  return (
    <div
      onClick={() => onPick(id)}
      className="flex items-center gap-2 hover-lift"
      style={{
        padding: '5px 12px',
        borderRadius: 6,
        background: 'var(--bg)',
        border: '1px solid var(--line)',
        marginTop: 4,
        cursor: 'pointer'
      }}
    >
      {relationTag && (
        <span
          style={{
            fontSize: 10.5,
            padding: '1px 6px',
            borderRadius: 4,
            background: 'var(--card-bg)',
            border: '1px solid var(--line)',
            color: 'var(--accent)',
            fontWeight: 600,
            whiteSpace: 'nowrap'
          }}
        >
          {relationTag}
        </span>
      )}
      <span
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 13,
          color: 'var(--ink)',
          whiteSpace: 'nowrap'
        }}
      >
        {targetNode ? (targetNode.title || targetNode.id) : id}
      </span>
      <span
        style={{
          fontSize: 12.5,
          color: 'var(--muted)',
          flex: 1,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}
      >
        {targetNode ? targetNode.one_liner : ''}
      </span>
      <span style={{ color: 'var(--muted)' }}>
        <Icon name="chev" size={14} />
      </span>
    </div>
  );
};

const SectionBlock: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children
}) => (
  <div style={{ marginTop: 12 }}>
    <div
      style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink-soft)' }}
    >
      {title}
    </div>
    {children}
  </div>
);

export const DetailSidebar: React.FC = () => {
  const {
    currentBoard,
    selectedConceptId,
    setSelectedConceptId,
    isEditingNode,
    setIsEditingNode,
    updateNode,
    deleteNode,
    showConfirm
  } = useGraphStore();

  const [copied, setCopied] = useState(false);
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');

  if (!selectedConceptId || !currentBoard) return null;
  const node = currentBoard.nodes.find((n) => n.id === selectedConceptId);
  if (!node) return null;

  // 动态自动推导关联关系 (支持 edges 边集、parentId、子节点与节点旧数据属性)
  interface RelationItem {
    id: string;
    tag?: string;
  }

  const prerequisites: RelationItem[] = [];
  const calls: RelationItem[] = [];
  const implementsRel: RelationItem[] = [];
  const applications: RelationItem[] = [];
  const related: RelationItem[] = [];

  const addUniqueItem = (list: RelationItem[], id: string, tag?: string) => {
    if (!id || id === node.id) return;
    if (!list.some((item) => item.id === id)) {
      list.push({ id, tag });
    }
  };

  // 1. 父节点关系
  if (node.parentId) {
    addUniqueItem(prerequisites, node.parentId, '父级概念');
  }

  // 2. 子节点关系 (衍生概念)
  (currentBoard.nodes || []).forEach((n) => {
    if (n.parentId === node.id) {
      addUniqueItem(applications, n.id, '子级概念');
    }
  });

  // 3. 静态数据字段 (prerequisite, related, application)
  const legacyNode = node as any;
  if (Array.isArray(legacyNode.prerequisite)) {
    legacyNode.prerequisite.forEach((id: string) => addUniqueItem(prerequisites, id, '依赖项'));
  }
  if (Array.isArray(legacyNode.related)) {
    legacyNode.related.forEach((id: string) => addUniqueItem(related, id, '相关项'));
  }
  if (Array.isArray(legacyNode.application)) {
    legacyNode.application.forEach((id: string) => addUniqueItem(applications, id, '应用项'));
  }

  // 4. 画板 Edge 边表关联推导
  (currentBoard.edges || []).forEach((edge) => {
    if (edge.toNodeId === node.id) {
      if (edge.relationType === 'prerequisite' || edge.relationType === 'depends_on') {
        addUniqueItem(prerequisites, edge.fromNodeId, '前置依赖');
      } else if (edge.relationType === 'calls') {
        addUniqueItem(calls, edge.fromNodeId, '上游调用');
      } else if (edge.relationType === 'implements') {
        addUniqueItem(implementsRel, edge.fromNodeId, '被实现项');
      } else if (edge.relationType === 'application') {
        addUniqueItem(applications, edge.fromNodeId, '基础来源');
      } else if (edge.relationType === 'related') {
        addUniqueItem(related, edge.fromNodeId, '相关');
      }
    }

    if (edge.fromNodeId === node.id) {
      if (edge.relationType === 'depends_on' || edge.relationType === 'prerequisite') {
        if (edge.relationType === 'depends_on') {
          addUniqueItem(prerequisites, edge.toNodeId, '依赖目标');
        } else {
          addUniqueItem(applications, edge.toNodeId, '下游依赖');
        }
      } else if (edge.relationType === 'calls') {
        addUniqueItem(calls, edge.toNodeId, '下游调用');
      } else if (edge.relationType === 'implements') {
        addUniqueItem(implementsRel, edge.toNodeId, '实现接口');
      } else if (edge.relationType === 'application') {
        addUniqueItem(applications, edge.toNodeId, '应用落地');
      } else if (edge.relationType === 'related') {
        addUniqueItem(related, edge.toNodeId, '相关');
      }
    }
  });

  const stageMatches = (node.stage || '').match(/\d+/g) || [];
  const stageLabel = stageMatches.length
    ? stageMatches.length > 1
      ? `阶段 ${stageMatches[0]}–${stageMatches[stageMatches.length - 1]}`
      : `阶段 ${stageMatches[0]}`
    : node.stage || 'stage-1';

  const sourceFile = node.sources && node.sources[0] ? node.sources[0].split('#')[0] : '';
  const domainColor = getDomainColor(node.domain);

  const handleCopySource = () => {
    if (sourceFile) {
      navigator.clipboard.writeText(sourceFile);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleAddLink = () => {
    if (!newLinkTitle.trim() || !newLinkUrl.trim()) return;
    const currentLinks = node.links || [];
    const updatedLinks = [...currentLinks, { title: newLinkTitle.trim(), url: newLinkUrl.trim() }];
    updateNode(node.id, { links: updatedLinks });
    setNewLinkTitle('');
    setNewLinkUrl('');
  };

  const handleRemoveLink = (index: number) => {
    const currentLinks = node.links || [];
    const updatedLinks = currentLinks.filter((_, idx) => idx !== index);
    updateNode(node.id, { links: updatedLinks });
  };

  const handleDeleteNode = () => {
    showConfirm({
      title: '删除概念节点',
      message: `确定要删除节点【${node.title || node.id}】吗？对应连线也将同步移除。`,
      confirmText: '确认删除',
      danger: true,
      onConfirm: () => {
        deleteNode(node.id);
      }
    });
  };

  return (
    <aside className="shrink-0 p-3 z-10" style={{ width: 400 }}>
      <div
        className="h-full flex flex-col overflow-hidden lift-1"
        style={{
          borderRadius: 10,
          background: 'var(--card-bg)',
          border: '1px solid var(--line)',
          padding: '16px 22px'
        }}
      >
        {/* 顶部 ID / 名称 & 编辑模式切换按钮 */}
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 18,
                color: 'var(--ink)',
                fontWeight: 600
              }}
            >
              {node.title || node.id}
            </span>
            {node.title && node.title !== node.id && (
              <span style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
                ID: {node.id}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsEditingNode(!isEditingNode)}
              style={{
                padding: '4px 10px',
                borderRadius: 6,
                fontSize: 12.5,
                background: isEditingNode ? 'var(--accent)' : 'var(--bg)',
                border: '1px solid var(--line)',
                color: isEditingNode ? 'var(--seg-ink)' : 'var(--ink-soft)',
                cursor: 'pointer',
                fontWeight: 500
              }}
            >
              {isEditingNode ? '完成编辑' : '编辑卡片'}
            </button>
            <button
              onClick={handleDeleteNode}
              title="删除该节点"
              style={{
                padding: '4px 8px',
                borderRadius: 6,
                fontSize: 12.5,
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#f87171',
                cursor: 'pointer'
              }}
            >
              删除
            </button>
          </div>
        </div>

        {/* 阶段与能力域 Badge */}
        <div className="flex items-center gap-3" style={{ marginTop: 10 }}>
          <span
            style={{
              padding: '4px 12px',
              borderRadius: 6,
              fontSize: 13,
              background: 'var(--accent)',
              color: 'var(--seg-ink)',
              fontWeight: 500
            }}
          >
            {stageLabel}
          </span>
          <span
            className="flex items-center gap-2"
            style={{
              padding: '4px 12px',
              borderRadius: 6,
              fontSize: 13,
              border: '1px solid var(--line)',
              color: 'var(--ink-soft)'
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: 99,
                background: domainColor
              }}
            />
            {node.domain}
          </span>
        </div>

        {/* 编辑模式表单 (Custom Card Editing) */}
        {isEditingNode ? (
          <div className="overflow-y-auto flex-1 mt-4 flex flex-col gap-3 pr-1">
            <div>
              <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 2 }}>
                节点显示名称 / 标题 (Title)
              </label>
              <input
                type="text"
                value={node.title ?? node.id}
                onChange={(e) => updateNode(node.id, { title: e.target.value })}
                placeholder="输入节点显示名称..."
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: 'var(--bg)',
                  border: '1px solid var(--line)',
                  color: 'var(--ink)',
                  fontSize: 13,
                  fontFamily: 'var(--font-mono)',
                  outline: 'none'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 2 }}>
                更换图标
              </label>
              <IconPicker
                selectedIcon={node.iconName || 'cpu'}
                onSelect={(icon: string) => updateNode(node.id, { iconName: icon })}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 2 }}>
                所属能力域
              </label>
              <select
                value={node.domain}
                onChange={(e) => updateNode(node.id, { domain: e.target.value })}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: 'var(--bg)',
                  border: '1px solid var(--line)',
                  color: 'var(--ink)',
                  fontSize: 13,
                  outline: 'none'
                }}
              >
                {(currentBoard.domains || []).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 2 }}>
                阶段标识 (Stage)
              </label>
              <input
                type="text"
                value={node.stage}
                onChange={(e) => updateNode(node.id, { stage: e.target.value })}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: 'var(--bg)',
                  border: '1px solid var(--line)',
                  color: 'var(--ink)',
                  fontSize: 13,
                  outline: 'none'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 2 }}>
                核心描述 (支持长文本)
              </label>
              <textarea
                rows={4}
                value={node.one_liner}
                onChange={(e) => updateNode(node.id, { one_liner: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px',
                  borderRadius: 6,
                  background: 'var(--bg)',
                  border: '1px solid var(--line)',
                  color: 'var(--ink)',
                  fontSize: 13,
                  outline: 'none',
                  resize: 'vertical'
                }}
              />
            </div>

            {/* 外部链接列表管理 */}
            <div>
              <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 2 }}>
                外部关联链接
              </label>
              {(node.links || []).map((link, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 mb-2 p-2 rounded" style={{ background: 'var(--bg)', border: '1px solid var(--line)', fontSize: 12 }}>
                  <a href={link.url} target="_blank" rel="noreferrer" style={{ color: 'var(--link)', textDecoration: 'underline', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {link.title}
                  </a>
                  <button type="button" onClick={() => handleRemoveLink(idx)} style={{ color: 'var(--muted)', border: 'none', background: 'none', cursor: 'pointer' }}>
                    ✕
                  </button>
                </div>
              ))}

              <div className="flex flex-col gap-2 mt-2">
                <input
                  type="text"
                  placeholder="链接标题 (如：GitHub 源码手册)"
                  value={newLinkTitle}
                  onChange={(e) => setNewLinkTitle(e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', borderRadius: 4, background: 'var(--bg)', border: '1px solid var(--line)', color: 'var(--ink)', fontSize: 12 }}
                />
                <input
                  type="text"
                  placeholder="URL 网址 (https://...)"
                  value={newLinkUrl}
                  onChange={(e) => setNewLinkUrl(e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', borderRadius: 4, background: 'var(--bg)', border: '1px solid var(--line)', color: 'var(--ink)', fontSize: 12 }}
                />
                <button
                  type="button"
                  onClick={handleAddLink}
                  style={{ padding: '6px 12px', borderRadius: 6, fontSize: 12, background: 'var(--bg)', border: '1px solid var(--line)', color: 'var(--accent)', cursor: 'pointer', fontWeight: 600 }}
                >
                  + 添加链接
                </button>
              </div>
            </div>

            <button
              onClick={handleDeleteNode}
              style={{
                marginTop: 12,
                padding: '8px',
                borderRadius: 6,
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#f87171',
                fontSize: 13,
                cursor: 'pointer'
              }}
            >
              删除该节点
            </button>
          </div>
        ) : (
          /* 查看模式 */
          <>
            <p
              style={{
                fontSize: 14.5,
                lineHeight: 1.6,
                fontStyle: 'italic',
                fontFamily: '"Noto Serif SC", Georgia, serif',
                color: 'var(--ink)',
                margin: '12px 0 0',
                whiteSpace: 'pre-wrap'
              }}
            >
              {node.one_liner}
            </p>

            {/* 外部链接列表 */}
            {node.links && node.links.length > 0 && (
              <SectionBlock title="外部关联资源 (Links)">
                <div className="flex flex-col gap-1.5 mt-1">
                  {node.links.map((link, idx) => (
                    <a
                      key={idx}
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between p-2 rounded hover-lift"
                      style={{
                        background: 'var(--bg)',
                        border: '1px solid var(--line)',
                        color: 'var(--link)',
                        fontSize: 13,
                        textDecoration: 'none'
                      }}
                    >
                      <span>{link.title}</span>
                      <Icon name="chev" size={13} />
                    </a>
                  ))}
                </div>
              </SectionBlock>
            )}

            {/* 自动联动的依赖与应用关系 */}
            <div className="overflow-y-auto flex-1 mt-2">
              {prerequisites.length > 0 && (
                <SectionBlock title="前置依赖概念 (Dependencies)">
                  {prerequisites.map((item) => (
                    <ConceptLinkItem key={item.id} id={item.id} relationTag={item.tag} onPick={setSelectedConceptId} />
                  ))}
                </SectionBlock>
              )}

              {calls.length > 0 && (
                <SectionBlock title="数据调用关系 (Calls)">
                  {calls.map((item) => (
                    <ConceptLinkItem key={item.id} id={item.id} relationTag={item.tag} onPick={setSelectedConceptId} />
                  ))}
                </SectionBlock>
              )}

              {implementsRel.length > 0 && (
                <SectionBlock title="架构实现关系 (Implements)">
                  {implementsRel.map((item) => (
                    <ConceptLinkItem key={item.id} id={item.id} relationTag={item.tag} onPick={setSelectedConceptId} />
                  ))}
                </SectionBlock>
              )}

              {applications.length > 0 && (
                <SectionBlock title="应用实例 (Applied In)">
                  {applications.map((item) => (
                    <ConceptLinkItem key={item.id} id={item.id} relationTag={item.tag} onPick={setSelectedConceptId} />
                  ))}
                </SectionBlock>
              )}

              {related.length > 0 && (
                <SectionBlock title="相关概念 (Related)">
                  {related.map((item) => (
                    <ConceptLinkItem key={item.id} id={item.id} relationTag={item.tag} onPick={setSelectedConceptId} />
                  ))}
                </SectionBlock>
              )}

              {sourceFile && (
                <SectionBlock title="源实验池 (Source Lab Pool)">
                  <div
                    className="flex items-center gap-3"
                    style={{
                      marginTop: 4,
                      padding: '6px 12px',
                      borderRadius: 6,
                      background: 'var(--bg)',
                      border: '1px solid var(--line)'
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 12.5,
                        color: 'var(--ink-soft)',
                        flex: 1,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {sourceFile}
                    </span>
                    <button
                      onClick={handleCopySource}
                      style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: 2 }}
                      title="复制路径"
                    >
                      {copied ? <Icon name="chev" size={15} /> : <Icon name="copy" size={15} />}
                    </button>
                  </div>
                </SectionBlock>
              )}
            </div>

            <div
              className="flex items-center justify-between shrink-0"
              style={{
                marginTop: 'auto',
                paddingTop: 10,
                borderTop: '1px solid var(--line)',
                fontSize: 12.5,
                color: 'var(--muted)'
              }}
            >
              <span>能力域：{node.domain}</span>
              <span>图标：{node.iconName || 'cpu'}</span>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
