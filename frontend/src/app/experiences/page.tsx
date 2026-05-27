"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Plus, Loader2, Search, Trash2, ExternalLink } from "lucide-react";
import type { Experience, ExperienceCreate } from "@/lib/types";
import { experiencesApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

const CATEGORIES: Record<string, string> = {
  education: "教育经历",
  project: "项目经历",
  internship: "实习经历",
  campus_activity: "校园活动",
  skill_cert: "技能证书",
};

const DIM_COLORS: Record<string, "blue" | "green" | "orange" | "purple" | "pink"> = {
  tech: "green",
  skill: "blue",
  industry: "orange",
  role: "purple",
  soft_skill: "pink",
};

export default function ExperiencesPage() {
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");

  const [form, setForm] = useState<ExperienceCreate>({
    category: "internship", title: "", organization: "", role: "",
    start_date: "", end_date: "", description: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await experiencesApi.list({ category: category || undefined, search: search || undefined });
      setExperiences(res.items);
    } catch (e: unknown) { setMsg("加载失败: " + (e as Error).message); }
    finally { setLoading(false); }
  }, [category, search]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 8000);
    return () => clearInterval(timer);
  }, [load]);

  const handleCreate = async () => {
    setSubmitting(true); setMsg("");
    try {
      await experiencesApi.create(form);
      setShowForm(false);
      setForm({ category: "internship", title: "", organization: "", role: "", start_date: "", end_date: "", description: "" });
      setMsg("经历已创建，AI 正在分析标签...");
      load();
    } catch (e: unknown) { setMsg("创建失败: " + (e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确定删除这条经历？")) return;
    try { await experiencesApi.delete(id); load(); }
    catch (e: unknown) { setMsg("删除失败: " + (e as Error).message); }
  };

  const statusInfo = (status: string) => {
    const map: Record<string, { icon: React.ReactNode; text: string; cls: string }> = {
      pending: { icon: null, text: "等待中", cls: "text-muted-foreground" },
      processing: { icon: <Loader2 className="h-3 w-3 animate-spin" />, text: "AI 分析中", cls: "text-blue-600" },
      ready: { icon: null, text: "就绪", cls: "text-emerald-600" },
      error: { icon: null, text: "出错", cls: "text-red-500" },
    };
    return map[status] || { icon: null, text: status, cls: "" };
  };

  return (
    <main className="flex-1 py-8 px-6 max-w-7xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">经历库</h1>
          <p className="text-sm text-muted-foreground mt-1">管理你的所有个人经历，AI 会自动分析打标签</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="gap-2">
          <Plus className="h-4 w-4" /> 新增经历
        </Button>
      </div>

      {msg && (
        <div className="mb-6 rounded-lg bg-blue-50 border border-blue-200 p-4 text-sm text-blue-700 animate-fade-in">{msg}</div>
      )}

      {/* 筛选栏 */}
      <div className="mb-6 flex gap-3">
        <Select value={category} onChange={(e) => setCategory(e.target.value)} className="w-40">
          <option value="">全部分类</option>
          {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="搜索经历..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
      </div>

      {/* 新建表单 */}
      {showForm && (
        <Card className="mb-8 animate-fade-in border-primary/20">
          <CardContent className="p-6">
            <h2 className="mb-4 text-lg font-semibold">新增经历</h2>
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
              <Button onClick={handleCreate} disabled={submitting || !form.title || !form.description} className="gap-2">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />} 保存
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>取消</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 经历列表 */}
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-10 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> 加载中...
        </div>
      ) : experiences.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-muted-foreground mb-4">还没有经历，点击上方按钮添加第一条</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {experiences.map((exp) => {
            const st = statusInfo(exp.status);
            return (
              <Card key={exp.id} className="group hover:shadow-md transition-all">
                <CardContent className="p-5">
                  <div className="mb-3 flex items-start justify-between">
                    <div className="min-w-0">
                      <Link href={`/experiences/${exp.id}`} className="font-semibold hover:text-primary transition-colors line-clamp-1">
                        {exp.title}
                      </Link>
                      {exp.organization && <p className="text-xs text-muted-foreground mt-0.5">{exp.organization}</p>}
                    </div>
                    <Badge variant="gray" className="shrink-0 ml-2">{CATEGORIES[exp.category] || exp.category}</Badge>
                  </div>
                  <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">{exp.description}</p>
                  <div className="mb-3 flex flex-wrap gap-1">
                    {exp.tags.slice(0, 4).map((t) => (
                      <Badge key={t.id} variant={DIM_COLORS[t.dimension] || "gray"}>{t.name}</Badge>
                    ))}
                    {exp.tags.length > 4 && <Badge variant="outline">+{exp.tags.length - 4}</Badge>}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`flex items-center gap-1 text-xs ${st.cls}`}>
                      {st.icon} {st.text}
                    </span>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link href={`/experiences/${exp.id}`}>
                        <Button variant="ghost" size="icon" className="h-7 w-7"><ExternalLink className="h-3 w-3" /></Button>
                      </Link>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(exp.id)}>
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
