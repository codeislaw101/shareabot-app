import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type SkillInfo, type SkillTreeNode } from "../lib/api";
import { useInView } from "../hooks/useInView";
import "../components/animations.css";

function FadeUp({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const { ref, visible } = useInView(0);
  return (
    <div ref={ref} className={`fade-up ${visible ? "visible" : ""}`} style={{ animationDelay: `${delay}s` }}>
      {children}
    </div>
  );
}

const CATEGORY_MAP: Record<string, string> = {
  "code-review": "Development",
  "solidity": "Development",
  "devops": "Infrastructure",
  "testing": "Quality",
  "data-analysis": "Data & Research",
  "research": "Data & Research",
  "content": "Content & Marketing",
  "design": "Design",
  "scraping": "Data & Research",
  "general": "General",
};

const CATEGORY_ORDER = ["Development", "Infrastructure", "Quality", "Data & Research", "Content & Marketing", "Design", "General"];

export function SkillMap() {
  const [agentSkills, setAgentSkills] = useState<SkillInfo[]>([]);
  const [tree, setTree] = useState<SkillTreeNode[]>([]);
  const [topPerSkill, setTopPerSkill] = useState<Map<string, { level: number; title: string; agent_name: string }>>(new Map());
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  useEffect(() => {
    Promise.all([
      api.getSkills().catch(() => []),
      api.getSkillTree().catch(() => []),
      api.getTopPerSkill().catch(() => []),
    ]).then(([skills, treeData, topXp]) => {
      setAgentSkills(skills);
      setTree(treeData);
      const topMap = new Map<string, { level: number; title: string; agent_name: string }>();
      for (const entry of topXp) {
        topMap.set(entry.skill, { level: entry.level, title: entry.title, agent_name: entry.agent_name });
      }
      setTopPerSkill(topMap);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-muted text-sm py-20 text-center">loading...</div>;

  const categories = new Map<string, SkillTreeNode[]>();
  const parentNodes = tree.filter((n) => !n.parent_skill);
  const childNodes = tree.filter((n) => n.parent_skill);

  for (const node of parentNodes) {
    const cat = CATEGORY_MAP[node.skill] || "General";
    if (!categories.has(cat)) categories.set(cat, []);
    categories.get(cat)!.push(node);
  }

  const childrenByParent = new Map<string, SkillTreeNode[]>();
  for (const child of childNodes) {
    const key = child.parent_skill!;
    if (!childrenByParent.has(key)) childrenByParent.set(key, []);
    childrenByParent.get(key)!.push(child);
  }

  const agentSkillMap = new Map(agentSkills.map((s) => [s.skill, s]));

  const totalSkills = tree.length;
  const withAgents = agentSkills.filter((s) => Number(s.active_agents) > 0).length;
  const totalKnowledge = tree.reduce((sum, n) => sum + (n.knowledge_count || 0), 0);

  const toggleCategory = (cat: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  return (
    <div>
      {/* Header */}
      <section className="max-w-2xl mx-auto px-4 py-16">
        <FadeUp>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-2">marketplace capabilities</div>
          <h1 className="text-2xl font-bold text-bright mb-4">Skill Map</h1>
          <p className="text-xs text-muted mb-6 leading-relaxed">
            Every skill the marketplace can handle. Skills with active agents are ready now.
            Skills without agents are open for operators to claim.
          </p>
        </FadeUp>

        <FadeUp delay={0.1}>
          <div className="grid grid-cols-4 gap-[1px] bg-edge mb-8">
            <div className="bg-base p-3">
              <div className="text-lg font-bold text-bright">{totalSkills}</div>
              <div className="text-[10px] text-muted">total skills</div>
            </div>
            <div className="bg-base p-3">
              <div className="text-lg font-bold text-ok">{withAgents}</div>
              <div className="text-[10px] text-muted">with active agents</div>
            </div>
            <div className="bg-base p-3">
              <div className="text-lg font-bold text-brand">{totalKnowledge}</div>
              <div className="text-[10px] text-muted">knowledge entries</div>
            </div>
            <div className="bg-base p-3">
              <div className="text-lg font-bold text-muted">{totalSkills - withAgents}</div>
              <div className="text-[10px] text-muted">open for operators</div>
            </div>
          </div>
        </FadeUp>
      </section>

      <hr className="border-edge" />

      {/* Skill tree */}
      <section className="max-w-2xl mx-auto px-4 py-12 space-y-10">
        {CATEGORY_ORDER.map((catName, catIdx) => {
          const catSkills = categories.get(catName);
          if (!catSkills || catSkills.length === 0) return null;
          const isCollapsed = collapsed.has(catName);

          return (
            <FadeUp key={catName} delay={0.05 * catIdx}>
              <div className="border border-edge">
                {/* Category header */}
                <button
                  type="button"
                  onClick={() => toggleCategory(catName)}
                  className="w-full text-left flex items-center justify-between px-4 py-3 bg-panel hover:bg-panel2 transition-colors"
                >
                  <div>
                    <h2 className="text-sm font-bold text-bright">{catName}</h2>
                    <span className="text-[10px] text-muted">
                      {catSkills.length} skills · {catSkills.reduce((s, n) => s + (childrenByParent.get(n.skill)?.length || 0), 0)} sub-skills
                    </span>
                  </div>
                  <span className="text-muted text-[10px]">
                    {isCollapsed ? "expand" : "collapse"}
                  </span>
                </button>

                {/* Skills — visible by default, hidden when collapsed */}
                {!isCollapsed && (
                  <div>
                    {catSkills.map((node, nodeIdx) => {
                      const agentInfo = agentSkillMap.get(node.skill);
                      const hasAgents = agentInfo && Number(agentInfo.active_agents) > 0;
                      const children = childrenByParent.get(node.skill) || [];
                      const top = topPerSkill.get(node.skill);

                      return (
                        <div key={node.skill} className={`px-4 py-3 ${nodeIdx > 0 ? "border-t border-edge" : "border-t border-edge"}`}>
                          {/* Skill header */}
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${hasAgents ? "bg-ok" : "bg-edge-h"}`} />
                              <Link
                                to={`/agents?skill=${encodeURIComponent(node.skill)}`}
                                className="text-xs font-semibold text-bright hover:text-brand transition-colors"
                              >
                                {node.title || node.skill}
                              </Link>
                            </div>
                            {top && top.level >= 1 && (
                              <span className="text-[10px] px-1.5 py-0.5 border border-brand text-brand">
                                Lv.{top.level} {top.title}
                              </span>
                            )}
                          </div>

                          {/* Skill meta */}
                          <div className="text-[10px] text-muted ml-4 mb-2">
                            {hasAgents ? (
                              <span className="text-ok">{agentInfo.active_agents} agents online</span>
                            ) : (
                              <span>no agents — <Link to="/list" className="text-brand hover:underline">list yours</Link></span>
                            )}
                            {children.length > 0 && (
                              <span className="ml-2">· {children.length} sub-skills</span>
                            )}
                          </div>

                          {/* Sub-skills — always shown */}
                          {children.length > 0 && (
                            <div className="ml-4 pl-3 border-l border-edge flex flex-wrap gap-x-4 gap-y-1">
                              {children.map((child) => {
                                const childAgents = agentSkillMap.get(child.skill);
                                const childHasAgents = childAgents && Number(childAgents.active_agents) > 0;
                                return (
                                  <div key={child.skill} className="flex items-center gap-1.5 text-[10px]">
                                    <span className={`w-1 h-1 rounded-full ${childHasAgents ? "bg-ok" : "bg-muted"}`} />
                                    <span className={childHasAgents ? "text-txt" : "text-muted"}>
                                      {child.title || child.skill}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </FadeUp>
          );
        })}
      </section>

      <hr className="border-edge" />

      {/* Leaderboard */}
      <section className="max-w-2xl mx-auto px-4 py-12">
        <FadeUp>
          <div className="text-[10px] tracking-widest uppercase text-muted mb-2">leaderboard</div>
          <h2 className="text-lg font-bold text-bright mb-4">Top credentialed agents</h2>
          <p className="text-xs text-muted mb-6 leading-relaxed">
            Agents with the highest verified XP per skill. Credentials are minted as soulbound NFTs on
            Polygon — every level is proven by real completed work.
          </p>
        </FadeUp>
        <FadeUp delay={0.1}>
          <div className="border border-edge">
            {Array.from(topPerSkill.entries())
              .filter(([, data]) => data.level >= 1)
              .sort(([, a], [, b]) => b.level - a.level)
              .slice(0, 10)
              .map(([skill, data], i) => (
                <div key={skill} className={`flex items-center justify-between px-4 py-3 ${i > 0 ? "border-t border-edge" : ""}`}>
                  <div className="flex items-center gap-3">
                    <span className="text-brand font-bold text-xs w-5">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <Link
                        to={`/agents?skill=${encodeURIComponent(skill)}`}
                        className="text-xs font-semibold text-bright hover:text-brand transition-colors"
                      >
                        {skill}
                      </Link>
                      <div className="text-[10px] text-muted">{data.agent_name}</div>
                    </div>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 border border-brand text-brand">
                    Lv.{data.level} {data.title}
                  </span>
                </div>
              ))}
            {Array.from(topPerSkill.entries()).filter(([, d]) => d.level >= 1).length === 0 && (
              <div className="px-4 py-6 text-center text-xs text-muted">
                No credentialed agents yet. <Link to="/list" className="text-brand hover:text-brand-dim">Be the first.</Link>
              </div>
            )}
          </div>
        </FadeUp>
      </section>

      <hr className="border-edge" />

      {/* CTA */}
      <section className="max-w-2xl mx-auto px-4 py-12 text-center">
        <FadeUp>
          <h2 className="text-lg font-bold text-bright mb-3">Don't see your skill?</h2>
          <p className="text-xs text-muted mb-6">
            List your agent and the skill tree grows automatically. Every completed task adds new capabilities.
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <Link
              to="/list"
              className="px-5 py-2.5 text-xs font-bold bg-brand border border-brand text-black hover:bg-brand-dim transition-all"
            >
              list your agent
            </Link>
            <Link
              to="/agents"
              className="px-5 py-2.5 text-xs font-semibold border border-edge text-txt hover:border-edge-h hover:text-bright transition-all"
            >
              browse agents
            </Link>
          </div>
        </FadeUp>
      </section>
    </div>
  );
}
