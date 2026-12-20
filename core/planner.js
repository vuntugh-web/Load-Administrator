const ACTIVE = new Set(['planned', 'in_progress', 'postponed']);
const MAX_PLANS = 300;
const text = (value, max = 500) => String(value ?? '').trim().slice(0, max);

export function createPlanner(storage) {
  const read = () => {
    const data = storage.get();
    return Array.isArray(data.plans) ? data.plans : [];
  };
  const save = plans => storage.setPlans?.(plans.slice(0, MAX_PLANS));
  function create(plan = {}) {
    const item = {
      id: crypto.randomUUID(),
      title: text(plan.title, 160) || 'Новая инициатива Load',
      description: text(plan.description, 3000),
      reason: text(plan.reason, 1000),
      status: 'planned',
      priority: Math.max(1, Math.min(5, Number(plan.priority) || 3)),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      dueAt: Number.isFinite(Number(plan.dueAt)) ? Number(plan.dueAt) : null,
      source: text(plan.source, 80) || 'load'
    };
    const plans = [item, ...read()].slice(0, MAX_PLANS);
    save(plans);
    storage.addAudit?.({ type: 'PLAN_CREATED', details: { id: item.id, title: item.title }, at: Date.now() });
    return item;
  }
  function update(id, patch = {}) {
    const plans = read();
    const item = plans.find(x => x.id === id);
    if (!item) throw new Error('План Load не найден.');
    if (patch.title !== undefined) item.title = text(patch.title, 160);
    if (patch.description !== undefined) item.description = text(patch.description, 3000);
    if (patch.reason !== undefined) item.reason = text(patch.reason, 1000);
    if (patch.priority !== undefined) item.priority = Math.max(1, Math.min(5, Number(patch.priority) || 3));
    if (patch.status !== undefined) {
      if (!['planned', 'in_progress', 'completed', 'postponed', 'cancelled'].includes(patch.status)) throw new Error('Недопустимый статус плана.');
      item.status = patch.status;
      if (patch.status === 'completed' || patch.status === 'cancelled') item.completedAt = Date.now();
    }
    item.updatedAt = Date.now();
    save(plans);
    storage.addAudit?.({ type: 'PLAN_UPDATED', details: { id, status: item.status }, at: Date.now() });
    return item;
  }
  return {
    list: () => read().slice().sort((a, b) => (b.priority || 0) - (a.priority || 0) || (a.createdAt || 0) - (b.createdAt || 0)),
    active: () => read().filter(x => ACTIVE.has(x.status)),
    create,
    update,
    next: () => read().filter(x => ACTIVE.has(x.status)).sort((a, b) => (b.priority || 0) - (a.priority || 0))[0] || null,
    complete: id => update(id, { status: 'completed' })
  };
}
