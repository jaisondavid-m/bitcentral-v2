import api from "@/api/axios.js";

const dataFrom = (response) => response.data?.data;

export async function listFAQQuestionCards() {
  const response = await api.get("/faq-questions/cards");
  return dataFrom(response) || [];
}

export async function listMyFAQQuestionSubmissions() {
  const response = await api.get("/faq-questions/my-submissions");
  return dataFrom(response) || [];
}

export async function submitFAQQuestion(levelId, questionText) {
  const response = await api.post(`/faq-questions/levels/${levelId}/questions`, {
    question_text: questionText,
  });
  return dataFrom(response);
}

export async function bulkUploadFAQQuestions(levelId, file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await api.post(
    `/admin/faq-questions/levels/${levelId}/questions/bulk`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return dataFrom(response);
}

export async function bulkPasteFAQQuestions(levelId, text) {
  const response = await api.post(`/admin/faq-questions/levels/${levelId}/questions/bulk`, { text });
  return dataFrom(response);
}

export async function getFAQBulkQuestionJob(jobId) {
  const response = await api.get(`/admin/faq-questions/bulk-jobs/${encodeURIComponent(jobId)}`);
  return dataFrom(response);
}

export async function listAdminFAQQuestions(status = "") {
  const params = status ? `?status=${encodeURIComponent(status)}` : "";
  const response = await api.get(`/admin/faq-questions/questions${params}`);
  return dataFrom(response) || [];
}

export async function createFAQQuestionCard(title) {
  const response = await api.post("/admin/faq-questions/cards", { title });
  return dataFrom(response);
}

export async function updateFAQQuestionCard(id, title) {
  const response = await api.put(`/admin/faq-questions/cards/${id}`, { title });
  return dataFrom(response);
}

export async function deleteFAQQuestionCard(id) {
  const response = await api.delete(`/admin/faq-questions/cards/${id}`);
  return dataFrom(response);
}

export async function createFAQQuestionLevel(cardId, title) {
  const response = await api.post(`/admin/faq-questions/cards/${cardId}/levels`, { title });
  return dataFrom(response);
}

export async function updateFAQQuestionLevel(id, title) {
  const response = await api.put(`/admin/faq-questions/levels/${id}`, { title });
  return dataFrom(response);
}

export async function deleteFAQQuestionLevel(id) {
  const response = await api.delete(`/admin/faq-questions/levels/${id}`);
  return dataFrom(response);
}

export async function reviewFAQQuestion(id, { action, questionText = "" }) {
  const response = await api.put(`/admin/faq-questions/questions/${id}/review`, {
    action,
    question_text: questionText,
  });
  return dataFrom(response);
}

export async function deleteFAQQuestion(id) {
  const response = await api.delete(`/admin/faq-questions/questions/${id}`);
  return dataFrom(response);
}
