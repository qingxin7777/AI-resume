"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Plus, Loader2, Trash2, ExternalLink, FileText } from "lucide-react";
import type { Job } from "@/lib/types";
import { jobsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [rawText, setRawText] = useState("");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await jobsApi.list(); setJobs(res.items); }
    catch (e: unknown) { setMsg("加载失败: " + (e as Error).message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); const t = setInterval(load, 8000); return () => clearInterval(t); }, [load]);

  const handleCreate = async () => {
    if (!rawText.trim()) return;
    setSubmitting(true); setMsg("");
    try {
      await jobsApi.create({ title: title || undefined, company: company || undefined, raw_text: rawText });
      setShowForm(false); setRawText(""); setTitle(""); setCompany("");
      setMsg("JD 已创建，AI 正在分析...");
      load();
    } catch (e: unknown) { setMsg("创建失败: " + (e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确定删除？")) return;
    try { await jobsApi.delete(id); load(); }
    catch (e: unknown) { setMsg("删除失败: " + (e as Error).message); }
  };

  const statusBadge = (status: string) => {
    if (status === "processing") return <Badge variant="blue" className="gap-1"><Loader2 className="h-3 w-3 animate-spin" /> 分析中</Badge>;
    if (status === "ready") return <Badge variant="green">已就绪</Badge>;
    if (status === "error") return <Badge variant="red">出错</Badge>;
    return <Badge variant="gray">等待中</Badge>;
  };

  return (
    <main className="flex-1 py-8 px-6 max-w-7xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">JD 管理</h1>
          <p className="text-sm text-muted-foreground mt-1">输入目标岗位的职位描述，AI 自动解析岗位需求</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="gap-2"><Plus className="h-4 w-4" /> 新增 JD</Button>
      </div>

      {msg && <div className="mb-6 rounded-lg bg-blue-50 border border-blue-200 p-4 text-sm text-blue-700 animate-fade-in">{msg}</div>}

      {showForm && (
        <Card className="mb-8 animate-fade-in border-primary/20">
          <CardContent className="p-6">
            <h2 className="mb-4 text-lg font-semibold">新增职位描述</h2>
            <div className="mb-4 flex gap-3">
              <Input placeholder="岗位名称（可选）" value={title} onChange={(e) => setTitle(e.target.value)} />
              <Input placeholder="公司（可选）" value={company} onChange={(e) => setCompany(e.target.value)} />
            </div>
            <Textarea placeholder="粘贴完整的职位描述（JD）..." rows={12} value={rawText} onChange={(e) => setRawText(e.target.value)} />
            <div className="mt-4 flex gap-3">
              <Button onClick={handleCreate} disabled={submitting || !rawText.trim()} className="gap-2">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />} 保存并分析
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>取消</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-10 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> 加载中...
        </div>
      ) : jobs.length === 0 ? (
        <div className="py-16 text-center">
          <FileText className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
          <p className="text-muted-foreground">还没有 JD，点击上方按钮粘贴第一条</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {jobs.map((job) => (
            <Card key={job.id} className="group hover:shadow-md transition-all">
              <CardContent className="p-5">
                <div className="mb-3 flex items-start justify-between">
                  <div>
                    <Link href={`/jobs/${job.id}`} className="font-semibold hover:text-primary transition-colors">
                      {job.title || "未命名岗位"}
                    </Link>
                    {job.company && <span className="ml-2 text-sm text-muted-foreground">{job.company}</span>}
                  </div>
                  {statusBadge(job.status)}
                </div>
                <p className="mb-3 line-clamp-3 text-sm text-muted-foreground">{job.raw_text}</p>
                {job.analysis?.keywords && (
                  <div className="mb-3 flex flex-wrap gap-1">
                    {job.analysis.keywords.slice(0, 10).map((kw, i) => (
                      <Badge key={i} variant="gray" className="text-xs">{kw}</Badge>
                    ))}
                    {job.analysis.keywords.length > 10 && (
                      <Badge variant="outline" className="text-xs">+{job.analysis.keywords.length - 10}</Badge>
                    )}
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <Link href={`/jobs/${job.id}`} className="flex items-center gap-1 text-sm text-primary hover:underline">
                    查看详情 <ExternalLink className="h-3 w-3" />
                  </Link>
                  <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={() => handleDelete(job.id)}>
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
