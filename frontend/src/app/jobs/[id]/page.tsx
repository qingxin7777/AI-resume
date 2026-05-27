"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Search, FileOutput, Loader2, Sparkles, CheckCircle2, BarChart3, Tag, Pencil, Check, X } from "lucide-react";
import type { Job, MatchResultWithExp } from "@/lib/types";
import { jobsApi, matchingApi, resumesApi } from "@/lib/api";
import { useAppStore } from "@/store/appStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [matching, setMatching] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: "", company: "", raw_text: "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const { setCurrentJob, setMatchResults, matchResults, selectedExperienceIds,
    toggleExperienceSelection, selectAllExperiences } = useAppStore();

  const load = useCallback(async () => {
    try {
      const data = await jobsApi.get(id); setJob(data);
      if (data.status === "ready") {
        try { const res = await matchingApi.getResults(id); setMatchResults(res.items); } catch { /* 还没匹配 */ }
      }
    } catch (e: unknown) { setMsg("加载失败: " + (e as Error).message); }
    finally { setLoading(false); }
  }, [id, setMatchResults]);

  useEffect(() => { setCurrentJob(id); load(); return () => { setCurrentJob(null); }; }, [id, setCurrentJob, load]);

  useEffect(() => {
    if (!job || job.status !== "processing") return;
    const t = setInterval(load, 5000); return () => clearInterval(t);
  }, [job?.status, load]);

  const handleMatch = async () => {
    setMatching(true); setMsg("");
    try {
      const res = await matchingApi.run(id); setMatchResults(res.data.items);
      setMsg(`匹配完成！共找到 ${res.data.total} 条相关经历`);
    } catch (e: unknown) { setMsg("匹配失败: " + (e as Error).message); }
    finally { setMatching(false); }
  };

  const handleGenerate = async () => {
    if (selectedExperienceIds.length === 0) { setMsg("请先选择至少一条经历"); return; }
    setGenerating(true); setMsg("");
    try {
      const res = await resumesApi.generate({ job_id: id, experience_ids: selectedExperienceIds, format: "markdown" });
      router.push(`/resumes/${res.data.id}`);
    } catch (e: unknown) { setMsg("生成失败: " + (e as Error).message); setGenerating(false); }
  };

  const startEdit = () => {
    if (!job) return;
    setEditForm({ title: job.title || "", company: job.company || "", raw_text: job.raw_text });
    setEditing(true);
    setMsg("");
  };

  const cancelEdit = () => {
    setEditing(false);
  };

  const handleSave = async () => {
    setSaving(true); setMsg("");
    try {
      await jobsApi.update(id, editForm);
      setEditing(false);
      setMsg("JD 已更新，AI 正在重新分析...");
      await load();
    } catch (e: unknown) { setMsg("保存失败: " + (e as Error).message); }
    finally { setSaving(false); }
  };

  if (loading) return (
    <main className="flex-1 py-8 px-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> 加载中...</div>
    </main>
  );
  if (!job) return (
    <main className="flex-1 py-8 px-6 max-w-5xl mx-auto"><p className="text-muted-foreground">JD 不存在</p></main>
  );

  const a = job.analysis;

  return (
    <main className="flex-1 py-8 px-6 max-w-5xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <Button variant="ghost" onClick={() => router.back()} className="gap-2"><ArrowLeft className="h-4 w-4" /> 返回</Button>
        {!editing && (
          <Button variant="outline" onClick={startEdit} className="gap-2">
            <Pencil className="h-4 w-4" /> 编辑
          </Button>
        )}
      </div>
      {msg && <div className="mb-6 rounded-lg bg-blue-50 border border-blue-200 p-4 text-sm text-blue-700 animate-fade-in">{msg}</div>}

      {/* Edit Form */}
      {editing && (
        <Card className="mb-8 animate-fade-in border-primary/20">
          <CardContent className="p-6">
            <h2 className="mb-4 text-lg font-semibold">编辑 JD</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input placeholder="岗位名称" value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              <Input placeholder="公司名称" value={editForm.company} onChange={(e) => setEditForm({ ...editForm, company: e.target.value })} />
            </div>
            <Textarea placeholder="职位描述 (JD)..." rows={8} value={editForm.raw_text}
              onChange={(e) => setEditForm({ ...editForm, raw_text: e.target.value })} className="mt-4" />
            <div className="mt-4 flex gap-3">
              <Button onClick={handleSave} disabled={saving || !editForm.raw_text} className="gap-2">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <Check className="h-4 w-4" /> 保存
              </Button>
              <Button variant="outline" onClick={cancelEdit} className="gap-2">
                <X className="h-4 w-4" /> 取消
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* JD Analysis */}
      {!editing && (
        <Card className="mb-8">
          <CardContent className="p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-bold">{job.title || "未命名岗位"}</h1>
              {job.company && <p className="text-muted-foreground mt-1">{job.company}</p>}
            </div>

            {job.status === "processing" && (
              <div className="flex items-center gap-2 text-sm text-blue-600 mb-4"><Loader2 className="h-4 w-4 animate-spin" /> AI 正在分析 JD...</div>
            )}

            {a && (
              <>
                {a.role_profile && (
                  <div className="mb-6 rounded-xl bg-gradient-to-r from-primary/5 to-purple-500/5 border p-5">
                    <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> 岗位画像</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-3">
                      <div><span className="text-muted-foreground">岗位：</span><span className="font-medium">{a.role_profile.title}</span></div>
                      <div><span className="text-muted-foreground">级别：</span><span className="font-medium">{a.role_profile.level}</span></div>
                      <div><span className="text-muted-foreground">部门：</span><span className="font-medium">{a.role_profile.department}</span></div>
                    </div>
                    <p className="text-sm text-muted-foreground">{a.role_profile.summary}</p>
                  </div>
                )}

                {a.core_abilities && a.core_abilities.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> 核心能力要求</h3>
                    <div className="flex flex-wrap gap-2">
                      {a.core_abilities.map((ab, i) => (
                        <Badge key={i} variant="blue" className="px-3 py-1.5">{ab}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  {a.required_skills && a.required_skills.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><BarChart3 className="h-4 w-4 text-amber-500" /> 必备技能</h3>
                      <div className="flex flex-wrap gap-2">
                        {a.required_skills.map((s, i) => (
                          <Badge key={i} variant={s.importance === "critical" ? "red" : "yellow"} className="px-3 py-1.5">
                            {s.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {a.preferred_skills && a.preferred_skills.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><Tag className="h-4 w-4 text-emerald-500" /> 加分技能</h3>
                      <div className="flex flex-wrap gap-2">
                        {a.preferred_skills.map((s, i) => (
                          <Badge key={i} variant="green" className="px-3 py-1.5">{s.name}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {a.keywords && a.keywords.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-3">关键词</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {a.keywords.map((kw, i) => <Badge key={i} variant="gray">{kw}</Badge>)}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Raw JD text */}
            <div className="mt-6 pt-6 border-t">
              <h3 className="text-sm font-semibold text-muted-foreground mb-2">JD 原文</h3>
              <div className="rounded-lg bg-muted/30 p-4 text-sm leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                {job.raw_text}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action buttons */}
      <div className="mb-8 flex gap-3">
        <Button onClick={handleMatch} disabled={matching || job.status !== "ready"} size="lg" className="gap-2">
          {matching ? <><Loader2 className="h-4 w-4 animate-spin" /> 匹配中...</> : <><Search className="h-4 w-4" /> 执行匹配</>}
        </Button>
        <Button onClick={handleGenerate} disabled={generating || selectedExperienceIds.length === 0} variant="secondary" size="lg" className="gap-2">
          {generating ? <><Loader2 className="h-4 w-4 animate-spin" /> 生成中...</> : <><FileOutput className="h-4 w-4" /> 生成简历 ({selectedExperienceIds.length})</>}
        </Button>
      </div>

      {/* Match results */}
      {matchResults.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">匹配结果 ({matchResults.length})</h2>
              <Button variant="ghost" size="sm" onClick={() =>
                selectAllExperiences(selectedExperienceIds.length === matchResults.length ? [] : matchResults.map(r => r.experience_id))
              }>
                {selectedExperienceIds.length === matchResults.length ? "取消全选" : "全选"}
              </Button>
            </div>

            <div className="space-y-3">
              {matchResults.map((r, idx) => {
                const selected = selectedExperienceIds.includes(r.experience_id);
                return (
                  <div key={r.experience_id} className={`flex items-start gap-4 rounded-lg border p-4 transition-all cursor-pointer ${selected ? "border-primary bg-primary/5 shadow-sm" : "hover:bg-muted/50"}`}
                    onClick={() => toggleExperienceSelection(r.experience_id)}>
                    <Checkbox checked={selected} onChange={() => toggleExperienceSelection(r.experience_id)} className="mt-1" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold text-muted-foreground w-6">#{idx + 1}</span>
                        <h3 className="font-semibold truncate">{r.experience_title}</h3>
                        <Badge variant="gray" className="shrink-0">{r.experience_category}</Badge>
                      </div>
                      <p className="mb-2 line-clamp-2 text-sm text-muted-foreground">{r.experience_description}</p>
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="flex items-center gap-1">
                          <span className="text-muted-foreground">综合得分</span>
                          <span className="font-bold text-primary">{(r.combined_score * 100).toFixed(0)}%</span>
                        </span>
                        <span className="text-muted-foreground">向量相似 {(r.vector_similarity_score * 100).toFixed(0)}%</span>
                        <span className="text-muted-foreground">标签重合 {(r.tag_overlap_score * 100).toFixed(0)}%</span>
                        {r.tags && r.tags.length > 0 && (
                          <div className="flex gap-1">
                            {r.tags.map((t, i) => <Badge key={i} variant="gray" className="text-[10px] px-1.5">{t}</Badge>)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
