"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw, Loader2, Pencil, Check, X } from "lucide-react";
import type { Experience, ExperienceCreate } from "@/lib/types";
import { experiencesApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const CATEGORIES: Record<string, string> = {
  education: "教育经历", project: "项目经历", internship: "实习经历",
  campus_activity: "校园活动", skill_cert: "技能证书",
};

const DIM_COLORS: Record<string, "blue" | "green" | "orange" | "purple" | "pink"> = {
  tech: "green", skill: "blue", industry: "orange", role: "purple", soft_skill: "pink",
};

export default function ExperienceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [exp, setExp] = useState<Experience | null>(null);
  const [loading, setLoading] = useState(true);
  const [retagging, setRetagging] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ExperienceCreate>({
    category: "internship", title: "", organization: "", role: "",
    start_date: "", end_date: "", description: "",
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try { const data = await experiencesApi.get(id); setExp(data); }
    catch (e: unknown) { setMsg("加载失败: " + (e as Error).message); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!exp || exp.status !== "processing") return;
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [exp?.status, load]);

  const handleRetag = async () => {
    setRetagging(true); setMsg("");
    try {
      await experiencesApi.retag(id);
      setMsg("AI 正在重新分析，请稍候...");
      setExp(prev => prev ? { ...prev, status: "processing" } : null);
      setTimeout(load, 5000);
    } catch (e: unknown) { setMsg("重试失败: " + (e as Error).message); }
    finally { setRetagging(false); }
  };

  const startEdit = () => {
    if (!exp) return;
    setForm({
      category: exp.category,
      title: exp.title,
      organization: exp.organization || "",
      role: exp.role || "",
      start_date: exp.start_date || "",
      end_date: exp.end_date || "",
      description: exp.description,
    });
    setEditing(true);
    setMsg("");
  };

  const cancelEdit = () => {
    setEditing(false);
  };

  const handleSave = async () => {
    setSaving(true); setMsg("");
    try {
      await experiencesApi.update(id, form);
      setEditing(false);
      setMsg("经历已更新，AI 正在重新分析标签...");
      await load();
    } catch (e: unknown) { setMsg("保存失败: " + (e as Error).message); }
    finally { setSaving(false); }
  };

  if (loading) return (
    <main className="flex-1 py-8 px-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> 加载中...</div>
    </main>
  );
  if (!exp) return (
    <main className="flex-1 py-8 px-6 max-w-3xl mx-auto"><p className="text-muted-foreground">经历不存在</p></main>
  );

  return (
    <main className="flex-1 py-8 px-6 max-w-3xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <Button variant="ghost" onClick={() => router.back()} className="gap-2">
          <ArrowLeft className="h-4 w-4" /> 返回
        </Button>
        {!editing && (
          <Button variant="outline" onClick={startEdit} className="gap-2">
            <Pencil className="h-4 w-4" /> 编辑
          </Button>
        )}
      </div>

      {msg && <div className="mb-6 rounded-lg bg-blue-50 border border-blue-200 p-4 text-sm text-blue-700 animate-fade-in">{msg}</div>}

      <Card>
        <CardContent className="p-8">
          {editing ? (
            /* ====== 编辑模式 ====== */
            <div>
              <h2 className="mb-4 text-lg font-semibold">编辑经历</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
                <Input placeholder="标题 *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                <Input placeholder="组织 / 公司 / 学校" value={form.organization || ""} onChange={(e) => setForm({ ...form, organization: e.target.value })} />
                <Input placeholder="岗位 / 角色" value={form.role || ""} onChange={(e) => setForm({ ...form, role: e.target.value })} />
                <Input placeholder="开始日期 (如 2023-06)" value={form.start_date || ""} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                <Input placeholder="结束日期" value={form.end_date || ""} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
              </div>
              <Textarea placeholder="详细描述你的经历..." rows={5} value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-4" />
              <div className="mt-4 flex gap-3">
                <Button onClick={handleSave} disabled={saving || !form.title || !form.description} className="gap-2">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <Check className="h-4 w-4" /> 保存
                </Button>
                <Button variant="outline" onClick={cancelEdit} className="gap-2">
                  <X className="h-4 w-4" /> 取消
                </Button>
              </div>
            </div>
          ) : (
            /* ====== 查看模式 ====== */
            <>
              {/* Header */}
              <div className="mb-6 flex items-start justify-between">
                <div>
                  <h1 className="text-2xl font-bold">{exp.title}</h1>
                  {exp.organization && <p className="text-muted-foreground mt-1">{exp.organization}</p>}
                  {exp.role && <p className="text-sm text-muted-foreground">{exp.role}</p>}
                  {(exp.start_date || exp.end_date) && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {exp.start_date || ""} {exp.end_date ? `— ${exp.end_date}` : "— 至今"}
                    </p>
                  )}
                </div>
                <Badge variant="secondary">{CATEGORIES[exp.category] || exp.category}</Badge>
              </div>

              {/* Description */}
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-muted-foreground mb-2">经历描述</h3>
                <div className="rounded-lg bg-muted/50 p-4 text-sm leading-relaxed whitespace-pre-wrap">
                  {exp.description}
                </div>
              </div>

              {/* Tags */}
              <div className="mb-6">
                <div className="flex items-center gap-3 mb-3">
                  <h3 className="text-sm font-semibold text-muted-foreground">
                    标签 ({exp.tags.length})
                  </h3>
                  <Button variant="outline" size="sm" onClick={handleRetag} disabled={retagging} className="gap-1 h-7">
                    <RefreshCw className={`h-3 w-3 ${retagging ? "animate-spin" : ""}`} /> 重新分析
                  </Button>
                  {exp.status === "processing" && (
                    <span className="flex items-center gap-1 text-xs text-blue-600">
                      <Loader2 className="h-3 w-3 animate-spin" /> AI 分析中...
                    </span>
                  )}
                </div>
                {exp.tags.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {exp.status === "processing" ? "AI 正在分析中..." : "暂无标签，点击重新分析"}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {exp.tags.map((t) => (
                      <Badge key={t.id} variant={DIM_COLORS[t.dimension] || "gray"} className="px-3 py-1">
                        {t.name}
                        <span className="ml-1.5 text-[10px] opacity-60">{t.dimension === "tech" ? "技术" : t.dimension === "skill" ? "技能" : t.dimension === "industry" ? "行业" : t.dimension === "role" ? "岗位" : "软技能"}</span>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* AI Analysis */}
              {exp.ai_analysis && (
                <>
                  {exp.ai_analysis.ability_analysis && (
                    <div className="mb-6">
                      <h3 className="text-sm font-semibold text-muted-foreground mb-2">AI 能力分析</h3>
                      <div className="rounded-lg border bg-muted/30 p-4 text-sm leading-relaxed">
                        {exp.ai_analysis.ability_analysis}
                      </div>
                    </div>
                  )}
                  {exp.ai_analysis.keywords && exp.ai_analysis.keywords.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-muted-foreground mb-2">关键词</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {exp.ai_analysis.keywords.map((kw, i) => (
                          <Badge key={i} variant="gray">{kw}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
