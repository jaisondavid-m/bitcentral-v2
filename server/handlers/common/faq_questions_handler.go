package common

import (
	"database/sql"
	"encoding/csv"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"path/filepath"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"server/config"
	"server/utils"

	"github.com/gin-gonic/gin"
)

const (
	maxFAQTextLength          = 5000
	maxFAQBulkUploadQuestions = 500
	maxFAQBulkUploadBytes     = 5 << 20
)

type FAQQuestionsHandler struct {
	DB *sql.DB
}

func NewFAQQuestionsHandler() *FAQQuestionsHandler {
	return &FAQQuestionsHandler{DB: config.GetAcademicDB()}
}

type FAQQuestion struct {
	ID           int64     `json:"id"`
	LevelID      int64     `json:"level_id"`
	QuestionText string    `json:"question_text"`
	Status       string    `json:"status,omitempty"`
	CreatedAt    time.Time `json:"created_at"`
}

type FAQLevel struct {
	ID        int64         `json:"id"`
	CardID    int64         `json:"card_id"`
	Title     string        `json:"title"`
	SortOrder int           `json:"sort_order"`
	Questions []FAQQuestion `json:"questions"`
}

type FAQCard struct {
	ID        int64      `json:"id"`
	Title     string     `json:"title"`
	SortOrder int        `json:"sort_order"`
	Levels    []FAQLevel `json:"levels"`
}

type FAQAdminQuestion struct {
	FAQQuestion
	AuthorUID   string `json:"author_uid"`
	AuthorEmail string `json:"author_email"`
	LevelTitle  string `json:"level_title"`
	CardTitle   string `json:"card_title"`
}

type faqLevelPosition struct {
	cardIndex  int
	levelIndex int
}

func faqJSONError(c *gin.Context, status int, message string) {
	c.JSON(status, gin.H{"success": false, "message": message})
}

func faqJSONSuccess(c *gin.Context, data interface{}) {
	c.JSON(http.StatusOK, gin.H{"success": true, "data": data})
}

func faqID(c *gin.Context, key string) (int64, bool) {
	id, err := strconv.ParseInt(c.Param(key), 10, 64)
	if err != nil || id < 1 {
		faqJSONError(c, http.StatusBadRequest, "A valid ID is required")
		return 0, false
	}
	return id, true
}

func faqTitle(value string) (string, error) {
	value = strings.TrimSpace(value)
	if value == "" || utf8.RuneCountInString(value) > 120 {
		return "", errors.New("title must be between 1 and 120 characters")
	}
	return value, nil
}

func faqQuestionText(value string) (string, error) {
	value = strings.TrimSpace(value)
	if value == "" || utf8.RuneCountInString(value) > maxFAQTextLength {
		return "", errors.New("question must be between 1 and 5000 characters")
	}
	return value, nil
}

func parseFAQQuestionUpload(reader io.Reader, extension string) ([]string, error) {
	switch strings.ToLower(extension) {
	case ".csv":
		return parseFAQQuestionCSV(reader)
	case ".json":
		return parseFAQQuestionJSON(reader)
	default:
		return nil, errors.New("file must be a .csv or .json file")
	}
}

func parseFAQQuestionCSV(reader io.Reader) ([]string, error) {
	csvReader := csv.NewReader(reader)
	csvReader.FieldsPerRecord = -1
	csvReader.TrimLeadingSpace = true

	header, err := csvReader.Read()
	if err != nil {
		return nil, errors.New("CSV must contain a question_text header")
	}

	questionColumn := -1
	for index, value := range header {
		name := strings.ToLower(strings.TrimSpace(strings.TrimPrefix(value, "\ufeff")))
		if name == "question_text" {
			if questionColumn >= 0 {
				return nil, errors.New("CSV must contain only one question_text column")
			}
			questionColumn = index
		}
	}
	if questionColumn < 0 {
		return nil, errors.New("CSV must contain a question_text header")
	}

	questions := make([]string, 0)
	rowNumber := 1
	for {
		row, err := csvReader.Read()
		if errors.Is(err, io.EOF) {
			break
		}
		rowNumber++
		if err != nil {
			return nil, fmt.Errorf("CSV row %d: %w", rowNumber, err)
		}
		if len(row) == 0 || (len(row) == 1 && strings.TrimSpace(row[0]) == "") {
			continue
		}
		if questionColumn >= len(row) {
			return nil, fmt.Errorf("CSV row %d is missing question_text", rowNumber)
		}
		question, err := faqQuestionText(row[questionColumn])
		if err != nil {
			return nil, fmt.Errorf("CSV row %d: %w", rowNumber, err)
		}
		questions = append(questions, question)
		if len(questions) > maxFAQBulkUploadQuestions {
			return nil, fmt.Errorf("CSV may contain at most %d questions", maxFAQBulkUploadQuestions)
		}
	}
	if len(questions) == 0 {
		return nil, errors.New("CSV must contain at least one question")
	}
	return questions, nil
}

func parseFAQQuestionJSON(reader io.Reader) ([]string, error) {
	data, err := io.ReadAll(io.LimitReader(reader, maxFAQBulkUploadBytes+1))
	if err != nil {
		return nil, fmt.Errorf("failed to read JSON file: %w", err)
	}
	if len(data) > maxFAQBulkUploadBytes {
		return nil, errors.New("file must be 5 MB or smaller")
	}

	var questions []string
	if err := json.Unmarshal(data, &questions); err != nil {
		var entries []struct {
			QuestionText string `json:"question_text"`
		}
		if objectErr := json.Unmarshal(data, &entries); objectErr != nil {
			return nil, errors.New(`JSON must be an array of strings or objects with a "question_text" field`)
		}
		questions = make([]string, 0, len(entries))
		for _, entry := range entries {
			questions = append(questions, entry.QuestionText)
		}
	}

	if len(questions) == 0 {
		return nil, errors.New("JSON must contain at least one question")
	}
	if len(questions) > maxFAQBulkUploadQuestions {
		return nil, fmt.Errorf("JSON may contain at most %d questions", maxFAQBulkUploadQuestions)
	}
	for index, value := range questions {
		question, err := faqQuestionText(value)
		if err != nil {
			return nil, fmt.Errorf("JSON question %d: %w", index+1, err)
		}
		questions[index] = question
	}
	return questions, nil
}

func parseFAQQuestionPaste(text string) ([]string, error) {
	if len([]byte(text)) > maxFAQBulkUploadBytes {
		return nil, errors.New("pasted questions must be 5 MB or smaller")
	}
	content := strings.TrimSpace(text)
	if content == "" {
		return nil, errors.New("paste at least one question")
	}
	if strings.HasPrefix(content, "[") && strings.HasSuffix(content, "]") {
		return parseFAQQuestionJSON(strings.NewReader(content))
	}

	lines := strings.Split(content, "\n")
	questions := make([]string, 0, len(lines))
	for index, line := range lines {
		if strings.TrimSpace(line) == "" {
			continue
		}
		question, err := faqQuestionText(line)
		if err != nil {
			return nil, fmt.Errorf("line %d: %w", index+1, err)
		}
		questions = append(questions, question)
		if len(questions) > maxFAQBulkUploadQuestions {
			return nil, fmt.Errorf("paste may contain at most %d questions", maxFAQBulkUploadQuestions)
		}
	}
	if len(questions) == 0 {
		return nil, errors.New("paste at least one question")
	}
	return questions, nil
}

func (h *FAQQuestionsHandler) ready(c *gin.Context) bool {
	if h.DB == nil {
		faqJSONError(c, http.StatusInternalServerError, "FAQ questions database is unavailable")
		return false
	}
	return true
}

func (h *FAQQuestionsHandler) GetPublishedCards(c *gin.Context) {
	if !h.ready(c) {
		return
	}

	rows, err := h.DB.Query(`SELECT id, title, sort_order FROM faq_question_cards ORDER BY sort_order, id`)
	if err != nil {
		log.Printf("FAQ: failed to load cards: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to load FAQ cards")
		return
	}
	cards := make([]FAQCard, 0)
	cardIndexes := make(map[int64]int)
	for rows.Next() {
		var card FAQCard
		if err := rows.Scan(&card.ID, &card.Title, &card.SortOrder); err != nil {
			rows.Close()
			log.Printf("FAQ: failed to read card row: %v", err)
			faqJSONError(c, http.StatusInternalServerError, "Failed to load FAQ cards")
			return
		}
		card.Levels = make([]FAQLevel, 0)
		cardIndexes[card.ID] = len(cards)
		cards = append(cards, card)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		log.Printf("FAQ: failed while reading cards: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to load FAQ cards")
		return
	}
	if err := rows.Close(); err != nil {
		log.Printf("FAQ: failed to close card rows: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to load FAQ cards")
		return
	}

	levelRows, err := h.DB.Query(`
		SELECT id, card_id, title, sort_order
		FROM faq_question_levels
		ORDER BY sort_order, id`)
	if err != nil {
		log.Printf("FAQ: failed to load levels: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to load FAQ levels")
		return
	}
	levelIndexes := make(map[int64]faqLevelPosition)
	for levelRows.Next() {
		var level FAQLevel
		if err := levelRows.Scan(&level.ID, &level.CardID, &level.Title, &level.SortOrder); err != nil {
			levelRows.Close()
			log.Printf("FAQ: failed to read level row: %v", err)
			faqJSONError(c, http.StatusInternalServerError, "Failed to load FAQ levels")
			return
		}
		cardIndex, exists := cardIndexes[level.CardID]
		if !exists {
			continue
		}
		level.Questions = make([]FAQQuestion, 0)
		levelIndex := len(cards[cardIndex].Levels)
		cards[cardIndex].Levels = append(cards[cardIndex].Levels, level)
		levelIndexes[level.ID] = faqLevelPosition{cardIndex: cardIndex, levelIndex: levelIndex}
	}
	if err := levelRows.Err(); err != nil {
		levelRows.Close()
		log.Printf("FAQ: failed while reading levels: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to load FAQ levels")
		return
	}
	if err := levelRows.Close(); err != nil {
		log.Printf("FAQ: failed to close level rows: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to load FAQ levels")
		return
	}

	questionRows, err := h.DB.Query(`
		SELECT id, level_id, question_text, created_at
		FROM faq_questions
		WHERE status = 'published' AND deleted_at IS NULL
		ORDER BY created_at, id`)
	if err != nil {
		log.Printf("FAQ: failed to load published questions: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to load FAQ questions")
		return
	}
	for questionRows.Next() {
		var question FAQQuestion
		if err := questionRows.Scan(&question.ID, &question.LevelID, &question.QuestionText, &question.CreatedAt); err != nil {
			questionRows.Close()
			log.Printf("FAQ: failed to read question row: %v", err)
			faqJSONError(c, http.StatusInternalServerError, "Failed to load FAQ questions")
			return
		}
		if position, exists := levelIndexes[question.LevelID]; exists {
			level := &cards[position.cardIndex].Levels[position.levelIndex]
			level.Questions = append(level.Questions, question)
		}
	}
	if err := questionRows.Err(); err != nil {
		questionRows.Close()
		log.Printf("FAQ: failed while reading questions: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to load FAQ questions")
		return
	}
	if err := questionRows.Close(); err != nil {
		log.Printf("FAQ: failed to close question rows: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to load FAQ questions")
		return
	}

	faqJSONSuccess(c, cards)
}

func (h *FAQQuestionsHandler) GetMySubmissions(c *gin.Context) {
	if !h.ready(c) {
		return
	}
	uid := utils.GetUserID(c)
	if uid == "" {
		faqJSONError(c, http.StatusUnauthorized, "Authentication required")
		return
	}

	rows, err := h.DB.Query(`
		SELECT id, level_id, question_text, status, created_at
		FROM faq_questions
		WHERE author_uid = ? AND deleted_at IS NULL
		ORDER BY created_at DESC, id DESC`, uid)
	if err != nil {
		log.Printf("FAQ: failed to load user submissions: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to load your submissions")
		return
	}
	defer rows.Close()

	questions := make([]FAQQuestion, 0)
	for rows.Next() {
		var question FAQQuestion
		if err := rows.Scan(&question.ID, &question.LevelID, &question.QuestionText, &question.Status, &question.CreatedAt); err != nil {
			log.Printf("FAQ: failed to read user submission: %v", err)
			faqJSONError(c, http.StatusInternalServerError, "Failed to load your submissions")
			return
		}
		questions = append(questions, question)
	}
	if err := rows.Err(); err != nil {
		log.Printf("FAQ: failed while reading user submissions: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to load your submissions")
		return
	}
	faqJSONSuccess(c, questions)
}

func (h *FAQQuestionsHandler) SubmitQuestion(c *gin.Context) {
	if !h.ready(c) {
		return
	}
	uid := utils.GetUserID(c)
	if uid == "" {
		faqJSONError(c, http.StatusUnauthorized, "Authentication required")
		return
	}
	levelID, ok := faqID(c, "level_id")
	if !ok {
		return
	}

	var body struct {
		QuestionText string `json:"question_text" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		faqJSONError(c, http.StatusBadRequest, "Question text is required")
		return
	}
	question, err := faqQuestionText(body.QuestionText)
	if err != nil {
		faqJSONError(c, http.StatusBadRequest, err.Error())
		return
	}

	var exists int
	if err := h.DB.QueryRow(`SELECT 1 FROM faq_question_levels WHERE id = ?`, levelID).Scan(&exists); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			faqJSONError(c, http.StatusNotFound, "FAQ level was not found")
			return
		}
		log.Printf("FAQ: failed to verify level: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to submit question")
		return
	}

	result, err := h.DB.Exec(`
		INSERT INTO faq_questions (level_id, author_uid, author_email, question_text, status)
		VALUES (?, ?, ?, ?, 'pending')`, levelID, uid, utils.GetUserEmail(c), question)
	if err != nil {
		log.Printf("FAQ: failed to save question: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to submit question")
		return
	}
	id, err := result.LastInsertId()
	if err != nil {
		log.Printf("FAQ: failed to read new question ID: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Question was saved but could not be loaded")
		return
	}
	faqJSONSuccess(c, gin.H{
		"id":            id,
		"level_id":      levelID,
		"question_text": question,
		"status":        "pending",
	})
}

func (h *FAQQuestionsHandler) AdminListQuestions(c *gin.Context) {
	if !h.ready(c) {
		return
	}
	status := strings.TrimSpace(c.Query("status"))
	if status != "" && status != "pending" && status != "published" && status != "rejected" {
		faqJSONError(c, http.StatusBadRequest, "Invalid question status")
		return
	}
	query := `
		SELECT q.id, q.level_id, q.question_text, q.status, q.created_at,
			q.author_uid, q.author_email, l.title, c.title
		FROM faq_questions q
		JOIN faq_question_levels l ON l.id = q.level_id
		JOIN faq_question_cards c ON c.id = l.card_id
		WHERE q.deleted_at IS NULL`
	args := make([]interface{}, 0, 1)
	if status != "" {
		query += ` AND q.status = ?`
		args = append(args, status)
	}
	query += ` ORDER BY CASE q.status WHEN 'pending' THEN 0 WHEN 'rejected' THEN 1 ELSE 2 END, q.created_at, q.id`

	rows, err := h.DB.Query(query, args...)
	if err != nil {
		log.Printf("FAQ: failed to load admin questions: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to load moderation queue")
		return
	}
	defer rows.Close()

	questions := make([]FAQAdminQuestion, 0)
	for rows.Next() {
		var question FAQAdminQuestion
		if err := rows.Scan(
			&question.ID, &question.LevelID, &question.QuestionText, &question.Status,
			&question.CreatedAt, &question.AuthorUID, &question.AuthorEmail,
			&question.LevelTitle, &question.CardTitle,
		); err != nil {
			log.Printf("FAQ: failed to read admin question: %v", err)
			faqJSONError(c, http.StatusInternalServerError, "Failed to load moderation queue")
			return
		}
		questions = append(questions, question)
	}
	if err := rows.Err(); err != nil {
		log.Printf("FAQ: failed while reading admin questions: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to load moderation queue")
		return
	}
	faqJSONSuccess(c, questions)
}

func (h *FAQQuestionsHandler) AdminBulkUploadQuestions(c *gin.Context) {
	if !h.ready(c) {
		return
	}
	levelID, ok := faqID(c, "level_id")
	if !ok {
		return
	}
	uid := utils.GetUserID(c)
	if uid == "" {
		faqJSONError(c, http.StatusUnauthorized, "Authentication required")
		return
	}

	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxFAQBulkUploadBytes+(1<<20))
	var questions []string
	var err error
	contentType := strings.ToLower(c.ContentType())
	if strings.HasPrefix(contentType, "multipart/form-data") {
		file, fileHeader, err := c.Request.FormFile("file")
		if err != nil {
			var maxBytesErr *http.MaxBytesError
			if errors.As(err, &maxBytesErr) {
				faqJSONError(c, http.StatusRequestEntityTooLarge, "Upload must be 5 MB or smaller")
				return
			}
			faqJSONError(c, http.StatusBadRequest, "A CSV or JSON file is required")
			return
		}
		defer file.Close()
		if c.Request.MultipartForm != nil {
			defer c.Request.MultipartForm.RemoveAll()
		}
		if fileHeader.Size > maxFAQBulkUploadBytes {
			faqJSONError(c, http.StatusRequestEntityTooLarge, "Upload must be 5 MB or smaller")
			return
		}

		questions, err = parseFAQQuestionUpload(file, filepath.Ext(fileHeader.Filename))
		if err != nil {
			faqJSONError(c, http.StatusBadRequest, err.Error())
			return
		}
	} else if strings.HasPrefix(contentType, "application/json") {
		var body struct {
			Text string `json:"text" binding:"required"`
		}
		if err := c.ShouldBindJSON(&body); err != nil {
			var maxBytesErr *http.MaxBytesError
			if errors.As(err, &maxBytesErr) {
				faqJSONError(c, http.StatusRequestEntityTooLarge, "Pasted content must be 5 MB or smaller")
				return
			}
			faqJSONError(c, http.StatusBadRequest, "Pasted questions are required")
			return
		}
		questions, err = parseFAQQuestionPaste(body.Text)
		if err != nil {
			faqJSONError(c, http.StatusBadRequest, err.Error())
			return
		}
	} else {
		faqJSONError(c, http.StatusUnsupportedMediaType, "Send a CSV/JSON file or pasted questions")
		return
	}

	tx, err := h.DB.BeginTx(c.Request.Context(), nil)
	if err != nil {
		log.Printf("FAQ: failed to begin bulk question upload: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to upload questions")
		return
	}
	defer tx.Rollback()

	var exists int
	if err := tx.QueryRowContext(c.Request.Context(), `SELECT 1 FROM faq_question_levels WHERE id = ?`, levelID).Scan(&exists); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			faqJSONError(c, http.StatusNotFound, "FAQ level was not found")
		} else {
			log.Printf("FAQ: failed to verify level %d for bulk upload: %v", levelID, err)
			faqJSONError(c, http.StatusInternalServerError, "Failed to upload questions")
		}
		return
	}

	stmt, err := tx.PrepareContext(c.Request.Context(), `
		INSERT INTO faq_questions
			(level_id, author_uid, author_email, question_text, status, reviewer_uid, reviewed_at)
		VALUES (?, ?, ?, ?, 'published', ?, CURRENT_TIMESTAMP)`)
	if err != nil {
		log.Printf("FAQ: failed to prepare bulk question insert: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to upload questions")
		return
	}
	defer stmt.Close()

	for _, question := range questions {
		if _, err := stmt.ExecContext(c.Request.Context(), levelID, uid, utils.GetUserEmail(c), question, uid); err != nil {
			log.Printf("FAQ: failed to insert bulk question for level %d: %v", levelID, err)
			faqJSONError(c, http.StatusInternalServerError, "Failed to upload questions")
			return
		}
	}
	if err := stmt.Close(); err != nil {
		log.Printf("FAQ: failed to close bulk question insert: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to upload questions")
		return
	}
	if err := tx.Commit(); err != nil {
		log.Printf("FAQ: failed to commit bulk question upload: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to upload questions")
		return
	}

	faqJSONSuccess(c, gin.H{
		"level_id":       levelID,
		"inserted_count": len(questions),
		"status":         "published",
	})
}

func (h *FAQQuestionsHandler) AdminCreateCard(c *gin.Context) {
	if !h.ready(c) {
		return
	}
	var body struct {
		Title string `json:"title" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		faqJSONError(c, http.StatusBadRequest, "Card title is required")
		return
	}
	title, err := faqTitle(body.Title)
	if err != nil {
		faqJSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	var order int
	if err := h.DB.QueryRow(`SELECT COALESCE(MAX(sort_order), 0) + 1 FROM faq_question_cards`).Scan(&order); err != nil {
		log.Printf("FAQ: failed to choose card order: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to create FAQ card")
		return
	}
	result, err := h.DB.Exec(`
		INSERT INTO faq_question_cards (title, sort_order, created_by)
		VALUES (?, ?, ?)`, title, order, utils.GetUserID(c))
	if err != nil {
		log.Printf("FAQ: failed to create card: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to create FAQ card")
		return
	}
	id, err := result.LastInsertId()
	if err != nil {
		log.Printf("FAQ: failed to read new card ID: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Card was created but could not be loaded")
		return
	}
	faqJSONSuccess(c, FAQCard{ID: id, Title: title, SortOrder: order, Levels: []FAQLevel{}})
}

func (h *FAQQuestionsHandler) AdminUpdateCard(c *gin.Context) {
	h.adminUpdateTitle(c, "faq_question_cards", "card_id")
}

func (h *FAQQuestionsHandler) AdminDeleteCard(c *gin.Context) {
	h.adminDeleteEntity(c, "faq_question_cards", "card_id")
}

func (h *FAQQuestionsHandler) AdminCreateLevel(c *gin.Context) {
	if !h.ready(c) {
		return
	}
	cardID, ok := faqID(c, "card_id")
	if !ok {
		return
	}
	var body struct {
		Title string `json:"title" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		faqJSONError(c, http.StatusBadRequest, "Level title is required")
		return
	}
	title, err := faqTitle(body.Title)
	if err != nil {
		faqJSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	var exists int
	if err := h.DB.QueryRow(`SELECT 1 FROM faq_question_cards WHERE id = ?`, cardID).Scan(&exists); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			faqJSONError(c, http.StatusNotFound, "FAQ card was not found")
			return
		}
		log.Printf("FAQ: failed to verify card: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to create FAQ level")
		return
	}
	var order int
	if err := h.DB.QueryRow(`SELECT COALESCE(MAX(sort_order), 0) + 1 FROM faq_question_levels WHERE card_id = ?`, cardID).Scan(&order); err != nil {
		log.Printf("FAQ: failed to choose level order: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to create FAQ level")
		return
	}
	result, err := h.DB.Exec(`
		INSERT INTO faq_question_levels (card_id, title, sort_order, created_by)
		VALUES (?, ?, ?, ?)`, cardID, title, order, utils.GetUserID(c))
	if err != nil {
		log.Printf("FAQ: failed to create level: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to create FAQ level")
		return
	}
	id, err := result.LastInsertId()
	if err != nil {
		log.Printf("FAQ: failed to read new level ID: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Level was created but could not be loaded")
		return
	}
	faqJSONSuccess(c, FAQLevel{ID: id, CardID: cardID, Title: title, SortOrder: order, Questions: []FAQQuestion{}})
}

func (h *FAQQuestionsHandler) AdminUpdateLevel(c *gin.Context) {
	h.adminUpdateTitle(c, "faq_question_levels", "level_id")
}

func (h *FAQQuestionsHandler) AdminDeleteLevel(c *gin.Context) {
	h.adminDeleteEntity(c, "faq_question_levels", "level_id")
}

func faqTableName(table string) (string, bool) {
	switch table {
	case "faq_question_cards":
		return "faq_question_cards", true
	case "faq_question_levels":
		return "faq_question_levels", true
	default:
		return "", false
	}
}

func (h *FAQQuestionsHandler) adminUpdateTitle(c *gin.Context, table, param string) {
	if !h.ready(c) {
		return
	}
	validatedTable, ok := faqTableName(table)
	if !ok {
		log.Printf("FAQ: rejected unsupported table %q", table)
		faqJSONError(c, http.StatusInternalServerError, "Invalid FAQ item type")
		return
	}
	table = validatedTable
	id, ok := faqID(c, param)
	if !ok {
		return
	}
	var body struct {
		Title string `json:"title" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		faqJSONError(c, http.StatusBadRequest, "Title is required")
		return
	}
	title, err := faqTitle(body.Title)
	if err != nil {
		faqJSONError(c, http.StatusBadRequest, err.Error())
		return
	}
	result, err := h.DB.Exec(`UPDATE `+table+` SET title = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, title, id)
	if err != nil {
		log.Printf("FAQ: failed to update %s: %v", table, err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to update FAQ title")
		return
	}
	if h.faqEntityNotFound(c, result, table, id) {
		return
	}
	faqJSONSuccess(c, gin.H{"id": id, "title": title})
}

func (h *FAQQuestionsHandler) faqEntityNotFound(c *gin.Context, result sql.Result, table string, id int64) bool {
	validatedTable, ok := faqTableName(table)
	if !ok {
		log.Printf("FAQ: rejected unsupported table %q", table)
		faqJSONError(c, http.StatusInternalServerError, "Invalid FAQ item type")
		return true
	}
	table = validatedTable
	affected, err := result.RowsAffected()
	if err != nil {
		log.Printf("FAQ: failed to check updated %s: %v", table, err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to update FAQ item")
		return true
	}
	if affected > 0 {
		return false
	}
	var exists int
	if err := h.DB.QueryRow(`SELECT 1 FROM `+table+` WHERE id = ?`, id).Scan(&exists); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			faqJSONError(c, http.StatusNotFound, "FAQ item was not found")
		} else {
			log.Printf("FAQ: failed to verify %s: %v", table, err)
			faqJSONError(c, http.StatusInternalServerError, "Failed to update FAQ item")
		}
		return true
	}
	return false
}

func (h *FAQQuestionsHandler) adminDeleteEntity(c *gin.Context, table, param string) {
	if !h.ready(c) {
		return
	}
	validatedTable, ok := faqTableName(table)
	if !ok {
		log.Printf("FAQ: rejected unsupported table %q", table)
		faqJSONError(c, http.StatusInternalServerError, "Invalid FAQ item type")
		return
	}
	table = validatedTable
	id, ok := faqID(c, param)
	if !ok {
		return
	}
	result, err := h.DB.Exec(`DELETE FROM `+table+` WHERE id = ?`, id)
	if err != nil {
		log.Printf("FAQ: failed to delete %s: %v", table, err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to delete FAQ item")
		return
	}
	affected, err := result.RowsAffected()
	if err != nil {
		log.Printf("FAQ: failed to check deleted %s: %v", table, err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to delete FAQ item")
		return
	}
	if affected == 0 {
		faqJSONError(c, http.StatusNotFound, "FAQ item was not found")
		return
	}
	faqJSONSuccess(c, gin.H{"deleted": true})
}

func (h *FAQQuestionsHandler) AdminReviewQuestion(c *gin.Context) {
	if !h.ready(c) {
		return
	}
	id, ok := faqID(c, "question_id")
	if !ok {
		return
	}
	var body struct {
		Action       string `json:"action" binding:"required"`
		QuestionText string `json:"question_text"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		faqJSONError(c, http.StatusBadRequest, "Review action is required")
		return
	}
	switch body.Action {
	case "approve":
		question, err := faqQuestionText(body.QuestionText)
		if err != nil {
			faqJSONError(c, http.StatusBadRequest, err.Error())
			return
		}
		result, err := h.DB.Exec(`
			UPDATE faq_questions
			SET question_text = ?, status = 'published', reviewer_uid = ?, reviewed_at = CURRENT_TIMESTAMP,
				updated_at = CURRENT_TIMESTAMP
			WHERE id = ? AND deleted_at IS NULL`,
			question, utils.GetUserID(c), id)
		if err != nil {
			log.Printf("FAQ: failed to approve question %d: %v", id, err)
			faqJSONError(c, http.StatusInternalServerError, "Failed to approve question")
			return
		}
		if h.faqQuestionNotFound(c, result, id) {
			return
		}
	case "reject":
		result, err := h.DB.Exec(`
			UPDATE faq_questions
			SET status = 'rejected', reviewer_uid = ?, reviewed_at = CURRENT_TIMESTAMP,
				updated_at = CURRENT_TIMESTAMP
			WHERE id = ? AND deleted_at IS NULL`,
			utils.GetUserID(c), id)
		if err != nil {
			log.Printf("FAQ: failed to reject question %d: %v", id, err)
			faqJSONError(c, http.StatusInternalServerError, "Failed to reject question")
			return
		}
		if h.faqQuestionNotFound(c, result, id) {
			return
		}
	default:
		faqJSONError(c, http.StatusBadRequest, "Action must be approve or reject")
		return
	}
	faqJSONSuccess(c, gin.H{"id": id, "status": map[string]string{"approve": "published", "reject": "rejected"}[body.Action]})
}

func (h *FAQQuestionsHandler) faqQuestionNotFound(c *gin.Context, result sql.Result, id int64) bool {
	affected, err := result.RowsAffected()
	if err != nil {
		log.Printf("FAQ: failed to inspect question update result: %v", err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to update question")
		return true
	}
	if affected > 0 {
		return false
	}
	var exists int
	if err := h.DB.QueryRow(`SELECT 1 FROM faq_questions WHERE id = ? AND deleted_at IS NULL`, id).Scan(&exists); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			faqJSONError(c, http.StatusNotFound, "FAQ question was not found")
		} else {
			log.Printf("FAQ: failed to verify question %d: %v", id, err)
			faqJSONError(c, http.StatusInternalServerError, "Failed to update question")
		}
		return true
	}
	return false
}

func (h *FAQQuestionsHandler) AdminDeleteQuestion(c *gin.Context) {
	if !h.ready(c) {
		return
	}
	id, ok := faqID(c, "question_id")
	if !ok {
		return
	}
	result, err := h.DB.Exec(`
		UPDATE faq_questions
		SET deleted_at = CURRENT_TIMESTAMP, deleted_by = ?, updated_at = CURRENT_TIMESTAMP
		WHERE id = ? AND deleted_at IS NULL`, utils.GetUserID(c), id)
	if err != nil {
		log.Printf("FAQ: failed to delete question %d: %v", id, err)
		faqJSONError(c, http.StatusInternalServerError, "Failed to delete question")
		return
	}
	if h.faqQuestionNotFound(c, result, id) {
		return
	}
	faqJSONSuccess(c, gin.H{"deleted": true})
}
