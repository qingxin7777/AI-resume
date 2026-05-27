"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Loader2, Trash2, FileOutput, Download, Eye } from "lucide-react";
import type { Resume } from "@/lib/types";
import { resumesApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function ResumesPage() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await resumesApi.list(); setResumes(res.items); }
    catch (e: unknown) { setMsg("加载失败: " + (e as Error).message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id: string) => {
    if (!confirm("确定删除？")) return;
    try { await resumesApi.delete(id); load(); }
    catch (e: unknown) { setMsg("删除失败: " + (e as Error).message); }
  };

  return (
    <main className="flex-1 py-8 px-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">简历列表</h1>
        <p className="text-sm text-muted-foreground mt-1">已生成的所有岗位定制简历</p>
      </div>

      {msg && <div className="mb-6 rounded-lg bg-blue-50 border border-blue-200 p-4 text-sm text-blue-700 animate-fade-in">{msg}</div>}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-10 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> 加载中...
        </div>
      ) : resumes.length === 0 ? (
        <div className="py-16 text-center">
          <FileOutput className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
          <p className="text-muted-foreground mb-4">还没有生成的简历</p>
          <Link href="/jobs"><Button variant="outline" className="gap-2">先去输入 JD</Button></Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {resumes.map((r) => (
            <Card key={r.id} className="group hover:shadow-md transition-all">
              <CardContent className="p-5">
                <Link href={`/resumes/${r.id}`} className="font-semibold hover:text-primary transition-colors line-clamp-1">
                  {r.title || "未命名简历"}
                </Link>
                <div className="flex items-center gap-2 mt-2 mb-4">
                  <Badge variant="gray">{r.format.toUpperCase()}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {new Date(r.created_at).toLocaleDateString("zh-CN")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Link href={`/resumes/${r.id}`}>
                    <Button variant="ghost" size="sm" className="gap-1 h-8"><Eye className="h-3 w-3" /> 查看</Button>
                  </Link>
                  <a href={resumesApi.exportUrl(r.id, r.format)}>
                    <Button variant="ghost" size="sm" className="gap-1 h-8"><Download className="h-3 w-3" /> 导出</Button>
                  </a>
                  <Button variant="ghost" size="icon" className="h-7 w-7 ml-auto opacity-0 group-hover:opacity-100" onClick={() => handleDelete(r.id)}>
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
