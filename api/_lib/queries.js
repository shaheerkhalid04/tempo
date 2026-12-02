// SQL shared by more than one route.

// A task together with its course name and colour.
export const TASK_SELECT = `
  SELECT t.id, t.course_id, t.title, t.type, t.due_date, t.priority, t.est_hours,
         t.status, t.completed_at, c.name AS course_name, c.color AS course_color
  FROM tasks t
  LEFT JOIN courses c ON c.id = t.course_id AND c.user_id = t.user_id`

// Soonest due date first; on the same day, high priority comes before medium and low.
export const URGENCY_ORDER = `
  ORDER BY t.due_date ASC,
           CASE t.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,
           t.id ASC`
