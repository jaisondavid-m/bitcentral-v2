package admin

import (
	"database/sql"
	"errors"
	"log"
	"net/http"
	"sort"
	"strings"
	"time"

	"server/config"

	"github.com/gin-gonic/gin"
)

type AnalyticsPoint struct {
	Label        string `json:"label"`
	FullDate     string `json:"full_date"`
	ActiveUsers  int    `json:"active_users"`
	RequestCount *int   `json:"request_count"`
	Cumulative   int    `json:"cumulative"`
}

type AnalyticsSummary struct {
	TotalUsers         *int             `json:"total_users"`
	ActiveToday        *int             `json:"active_today"`
	PeakDailyUsers     *int             `json:"peak_daily_users"`
	PeakDate           *string          `json:"peak_date"`
	TotalRequests      *int             `json:"total_requests"`
	ActiveMonthlyUsers *int             `json:"active_monthly_users"`
	EngagementRate     *float64         `json:"engagement_rate"`
	Timeframe          string           `json:"timeframe"`
	ChangePercent      *float64         `json:"change_percent"`
	PeriodHigh         *int             `json:"period_high"`
	PeriodLow          *int             `json:"period_low"`
	PeriodAverage      *int             `json:"period_average"`
	PeriodVolume       *int             `json:"period_volume"`
	Points             []AnalyticsPoint `json:"points"`
}

func analyticsInt(value int) *int {
	return &value
}

func analyticsUnavailable(c *gin.Context, metric string, err error) {
	log.Printf("admin analytics unavailable for %s: %v", metric, err)
	c.JSON(http.StatusServiceUnavailable, gin.H{
		"success": false,
		"message": "Analytics data is currently unavailable.",
	})
}

func queryAnalyticsBuckets(db *sql.DB, query string) (map[string]AnalyticsPoint, error) {
	rows, err := db.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	points := make(map[string]AnalyticsPoint)
	for rows.Next() {
		var key string
		var activeUsers, requestCount int
		if err := rows.Scan(&key, &activeUsers, &requestCount); err != nil {
			return nil, err
		}
		points[key] = AnalyticsPoint{
			FullDate:     key,
			ActiveUsers:  activeUsers,
			RequestCount: analyticsInt(requestCount),
		}
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return points, nil
}

// GET /admin/analytics
// Returns database-backed aggregate metrics and activity time series.
func (h *AdminHandler) GetAnalytics(c *gin.Context) {
	timeframe := strings.ToLower(strings.TrimSpace(c.DefaultQuery("timeframe", "24h")))
	if timeframe != "24h" && timeframe != "7d" && timeframe != "30d" && timeframe != "all" && timeframe != "growth" {
		timeframe = "24h"
	}

	dbCore := h.DB
	dbLogs := config.GetLogsDB()
	if dbLogs == nil {
		dbLogs = dbCore
	}
	if dbCore == nil || dbLogs == nil {
		analyticsUnavailable(c, "database connection", errors.New("database connection is not configured"))
		return
	}

	var totalUsers int
	if err := dbCore.QueryRow(`SELECT COUNT(*) FROM users`).Scan(&totalUsers); err != nil {
		analyticsUnavailable(c, "registered accounts", err)
		return
	}

	nowIST := time.Now().UTC().Add(5*time.Hour + 30*time.Minute)
	todayDate := nowIST.Format("2006-01-02")

	var todayLogsActive int
	if err := dbLogs.QueryRow(`
		SELECT COUNT(DISTINCT user_uid)
		FROM audit_logs
		WHERE user_uid != '' AND user_uid IS NOT NULL
		  AND DATE(CONVERT_TZ(created_at, '+00:00', '+05:30')) = ?
	`, todayDate).Scan(&todayLogsActive); err != nil {
		analyticsUnavailable(c, "today's audit activity", err)
		return
	}

	var todayUsersActive int
	if err := dbCore.QueryRow(`
		SELECT COUNT(*)
		FROM users
		WHERE (last_seen_at LIKE ? OR last_seen_at LIKE ?)
	`, todayDate+"%", nowIST.Format("2006-01-02")+"%").Scan(&todayUsersActive); err != nil {
		analyticsUnavailable(c, "today's account activity", err)
		return
	}

	todayActive := todayLogsActive
	if todayUsersActive > todayActive {
		todayActive = todayUsersActive
	}

	var peakFromStats int
	var peakDateFromStats string
	err := dbLogs.QueryRow(`
		SELECT COALESCE(MAX(active_users_count), 0), COALESCE(date, '')
		FROM daily_active_user_stats
		GROUP BY date
		ORDER BY active_users_count DESC
		LIMIT 1
	`).Scan(&peakFromStats, &peakDateFromStats)
	if err != nil && err != sql.ErrNoRows {
		analyticsUnavailable(c, "historical daily activity snapshots", err)
		return
	}

	var peakFromLogs int
	var peakDateFromLogs string
	err = dbLogs.QueryRow(`
		SELECT COUNT(DISTINCT user_uid) AS dau,
		       DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', '+05:30'), '%Y-%m-%d') AS dt
		FROM audit_logs
		WHERE user_uid != '' AND user_uid IS NOT NULL
		GROUP BY dt
		ORDER BY dau DESC
		LIMIT 1
	`).Scan(&peakFromLogs, &peakDateFromLogs)
	if err != nil && err != sql.ErrNoRows {
		analyticsUnavailable(c, "historical audit activity", err)
		return
	}

	peakUsers := peakFromLogs
	peakDate := peakDateFromLogs
	if peakFromStats > peakUsers {
		peakUsers = peakFromStats
		peakDate = peakDateFromStats
	}
	if todayActive > peakUsers {
		peakUsers = todayActive
		peakDate = todayDate
	}

	if todayDate != "" {
		if _, err := dbLogs.Exec(`
			INSERT INTO daily_active_user_stats (date, active_users_count, total_users_count)
			VALUES (?, ?, ?)
			ON DUPLICATE KEY UPDATE
			  active_users_count = GREATEST(active_users_count, VALUES(active_users_count)),
			  total_users_count = VALUES(total_users_count)
		`, todayDate, todayActive, totalUsers); err != nil {
			log.Printf("admin analytics failed to persist today's snapshot: %v", err)
		}
	}

	var monthlyActive int
	if err := dbLogs.QueryRow(`
		SELECT COUNT(DISTINCT user_uid)
		FROM audit_logs
		WHERE user_uid != '' AND user_uid IS NOT NULL
		  AND created_at >= NOW() - INTERVAL 30 DAY
	`).Scan(&monthlyActive); err != nil {
		analyticsUnavailable(c, "30-day active accounts", err)
		return
	}

	var totalRequests int
	if err := dbLogs.QueryRow(`SELECT COUNT(*) FROM audit_logs`).Scan(&totalRequests); err != nil {
		analyticsUnavailable(c, "audit log event count", err)
		return
	}

	var engagementRate *float64
	if totalUsers > 0 {
		rate := (float64(monthlyActive) / float64(totalUsers)) * 100
		if rate > 100 {
			rate = 100
		}
		engagementRate = &rate
	}

	points := make([]AnalyticsPoint, 0)

	switch timeframe {
	case "24h":
		hourMap, err := queryAnalyticsBuckets(dbLogs, `
			SELECT DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', '+05:30'), '%Y-%m-%d %H:00') AS hr,
			       COUNT(DISTINCT user_uid) AS active_users,
			       COUNT(*) AS req_count
			FROM audit_logs
			WHERE created_at >= NOW() - INTERVAL 24 HOUR
			GROUP BY hr
			ORDER BY hr ASC
		`)
		if err != nil {
			analyticsUnavailable(c, "24-hour activity series", err)
			return
		}

		for i := 23; i >= 0; i-- {
			t := nowIST.Add(-time.Duration(i) * time.Hour)
			key := t.Format("2006-01-02 15:00")
			label := t.Format("15:00")

			pt, exists := hourMap[key]
			if !exists {
				pt = AnalyticsPoint{
					Label:        label,
					FullDate:     key,
					ActiveUsers:  0,
					RequestCount: analyticsInt(0),
				}
			} else {
				pt.Label = label
			}
			points = append(points, pt)
		}

	case "7d":
		dayMap, err := queryAnalyticsBuckets(dbLogs, `
			SELECT DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', '+05:30'), '%Y-%m-%d') AS dt,
			       COUNT(DISTINCT user_uid) AS active_users,
			       COUNT(*) AS req_count
			FROM audit_logs
			WHERE created_at >= NOW() - INTERVAL 7 DAY
			GROUP BY dt
			ORDER BY dt ASC
		`)
		if err != nil {
			analyticsUnavailable(c, "7-day activity series", err)
			return
		}

		for i := 6; i >= 0; i-- {
			t := nowIST.AddDate(0, 0, -i)
			key := t.Format("2006-01-02")
			label := t.Format("Mon")
			if i == 0 {
				label = "Today"
			}

			pt, exists := dayMap[key]
			if !exists {
				au := 0
				if i == 0 {
					au = todayActive
				}
				pt = AnalyticsPoint{
					Label:        label,
					FullDate:     key,
					ActiveUsers:  au,
					RequestCount: analyticsInt(0),
				}
			} else {
				pt.Label = label
				if i == 0 && todayActive > pt.ActiveUsers {
					pt.ActiveUsers = todayActive
				}
			}
			points = append(points, pt)
		}

	case "30d":
		dayMap, err := queryAnalyticsBuckets(dbLogs, `
			SELECT DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', '+05:30'), '%Y-%m-%d') AS dt,
			       COUNT(DISTINCT user_uid) AS active_users,
			       COUNT(*) AS req_count
			FROM audit_logs
			WHERE created_at >= NOW() - INTERVAL 30 DAY
			GROUP BY dt
			ORDER BY dt ASC
		`)
		if err != nil {
			analyticsUnavailable(c, "30-day activity series", err)
			return
		}

		for i := 29; i >= 0; i-- {
			t := nowIST.AddDate(0, 0, -i)
			key := t.Format("2006-01-02")
			label := t.Format("02 Jan")

			pt, exists := dayMap[key]
			if !exists {
				au := 0
				if i == 0 {
					au = todayActive
				}
				pt = AnalyticsPoint{
					Label:        label,
					FullDate:     key,
					ActiveUsers:  au,
					RequestCount: analyticsInt(0),
				}
			} else {
				pt.Label = label
				if i == 0 && todayActive > pt.ActiveUsers {
					pt.ActiveUsers = todayActive
				}
			}
			points = append(points, pt)
		}

	case "all", "growth":
		monthMap := make(map[string]int)
		rows, err := dbCore.Query(`
			SELECT DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', '+05:30'), '%Y-%m') AS ym,
			       COUNT(*) AS cnt
			FROM users
			WHERE created_at IS NOT NULL AND created_at != ''
			GROUP BY ym
			ORDER BY ym ASC
		`)
		if err != nil {
			analyticsUnavailable(c, "registration history", err)
			return
		}
		defer rows.Close()
		for rows.Next() {
			var ym string
			var count int
			if err := rows.Scan(&ym, &count); err != nil {
				analyticsUnavailable(c, "registration history", err)
				return
			}
			if ym != "" {
				monthMap[ym] = count
			}
		}
		if err := rows.Err(); err != nil {
			analyticsUnavailable(c, "registration history", err)
			return
		}

		runningCumulative := 0
		var keys []string
		for key := range monthMap {
			keys = append(keys, key)
		}
		sort.Strings(keys)

		for _, key := range keys {
			runningCumulative += monthMap[key]
			t, err := time.Parse("2006-01", key)
			if err != nil {
				analyticsUnavailable(c, "registration history", err)
				return
			}
			points = append(points, AnalyticsPoint{
				Label:       t.Format("Jan '06"),
				FullDate:    key,
				ActiveUsers: monthMap[key],
				Cumulative:  runningCumulative,
			})
		}
	}

	var periodHigh, periodLow, periodAverage, periodVolume *int
	var changePercent *float64
	totalSum := 0
	totalVol := 0
	requestCountsAvailable := len(points) > 0

	for i, p := range points {
		val := p.ActiveUsers
		if timeframe == "all" || timeframe == "growth" {
			val = p.Cumulative
		}
		if i == 0 || val > *periodHigh {
			periodHigh = analyticsInt(val)
		}
		if i == 0 || val < *periodLow {
			periodLow = analyticsInt(val)
		}
		totalSum += val
		if p.RequestCount == nil {
			requestCountsAvailable = false
		} else {
			totalVol += *p.RequestCount
		}
	}

	if len(points) > 0 {
		periodAverage = analyticsInt(totalSum / len(points))
		if requestCountsAvailable {
			periodVolume = analyticsInt(totalVol)
		}
	}

	if len(points) >= 2 {
		firstVal := points[0].ActiveUsers
		lastVal := points[len(points)-1].ActiveUsers
		if timeframe == "all" || timeframe == "growth" {
			firstVal = points[0].Cumulative
			lastVal = points[len(points)-1].Cumulative
		}

		change := 0.0
		if firstVal > 0 {
			change = (float64(lastVal-firstVal) / float64(firstVal)) * 100
		} else if lastVal > 0 {
			change = 100.0
		}
		changePercent = &change
	}

	var peakDateValue *string
	if peakDate != "" {
		peakDateValue = &peakDate
	}

	summary := AnalyticsSummary{
		TotalUsers:         analyticsInt(totalUsers),
		ActiveToday:        analyticsInt(todayActive),
		PeakDailyUsers:     analyticsInt(peakUsers),
		PeakDate:           peakDateValue,
		TotalRequests:      analyticsInt(totalRequests),
		ActiveMonthlyUsers: analyticsInt(monthlyActive),
		EngagementRate:     engagementRate,
		Timeframe:          timeframe,
		ChangePercent:      changePercent,
		PeriodHigh:         periodHigh,
		PeriodLow:          periodLow,
		PeriodAverage:      periodAverage,
		PeriodVolume:       periodVolume,
		Points:             points,
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    summary,
	})
}
