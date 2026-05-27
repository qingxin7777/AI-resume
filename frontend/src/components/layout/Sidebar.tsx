"use client";

import { useAppStore } from "@/store/appStore";

export default function Sidebar() {
  const { currentJobId, matchResults, selectedExperienceIds } = useAppStore();

  if (!currentJobId) return null;

  return (
    <aside className="w-60 shrink-0 border-r bg-white p-4">
      <h3 className="mb-3 text-sm font-semibold text-gray-500">当前状态</h3>
      <div className="space-y-3 text-sm">
        <div className="rounded bg-blue-50 p-2 text-blue-800">
          匹配结果：{matchResults.length} 条
        </div>
        <div className="rounded bg-green-50 p-2 text-green-800">
          已选经历：{selectedExperienceIds.length} 条
        </div>
      </div>
      <div className="mt-6">
        <h3 className="mb-2 text-sm font-semibold text-gray-500">操作步骤</h3>
        <ol className="list-inside list-decimal space-y-1 text-xs text-gray-500">
          <li>录入经历库</li>
          <li>输入目标 JD</li>
          <li>执行匹配</li>
          <li>选择经历</li>
          <li>生成简历</li>
        </ol>
      </div>
    </aside>
  );
}
