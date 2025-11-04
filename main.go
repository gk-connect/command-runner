package main

import (
	"encoding/json"
	"fmt"
	"io/ioutil"
	"net/http"
	"os/exec"
	"regexp"
	"strings"

	"github.com/gin-gonic/gin"
)

type Command struct {
	Cmd   string `json:"cmd"`
	Group string `json:"group"`
	Name  string `json:"name,omitempty"`
}

type CommandExecuteRequest struct {
	Cmd       string            `json:"cmd"`
	Variables map[string]string `json:"variables"`
}

type CommandExecuteResponse struct {
	Output string `json:"output"`
	Error  string `json:"error,omitempty"`
}

var commands []Command

func main() {
	// Load commands from JSON file
	loadCommands()

	r := gin.Default()

	// Serve static files
	r.Static("/static", "./static")
	r.LoadHTMLGlob("templates/*")

	// Routes
	r.GET("/", func(c *gin.Context) {
		c.HTML(http.StatusOK, "index.html", nil)
	})

	r.GET("/api/commands", getCommands)
	r.POST("/api/execute", executeCommand)

	fmt.Println("Server starting on http://localhost:8080")
	r.Run(":8080")
}

func loadCommands() {
	data, err := ioutil.ReadFile("commands.json")
	if err != nil {
		fmt.Println("Error reading commands.json:", err)
		return
	}

	err = json.Unmarshal(data, &commands)
	if err != nil {
		fmt.Println("Error parsing commands.json:", err)
		return
	}

	fmt.Printf("Loaded %d commands\n", len(commands))
}

func getCommands(c *gin.Context) {
	search := c.Query("search")
	group := c.Query("group")

	filtered := commands
	if search != "" {
		search = strings.ToLower(search)
		var result []Command
		for _, cmd := range commands {
			if strings.Contains(strings.ToLower(cmd.Cmd), search) ||
				strings.Contains(strings.ToLower(cmd.Group), search) ||
				strings.Contains(strings.ToLower(cmd.Name), search) {
				result = append(result, cmd)
			}
		}
		filtered = result
	}

	if group != "" {
		var result []Command
		for _, cmd := range filtered {
			if cmd.Group == group {
				result = append(result, cmd)
			}
		}
		filtered = result
	}

	c.JSON(http.StatusOK, filtered)
}

func executeCommand(c *gin.Context) {
	var req CommandExecuteRequest
	if err := c.BindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, CommandExecuteResponse{
			Error: "Invalid request",
		})
		return
	}

	// Replace template variables
	cmdStr := req.Cmd
	for key, value := range req.Variables {
		placeholder := "{{" + key + "}}"
		cmdStr = strings.ReplaceAll(cmdStr, placeholder, value)
	}

	// Check if there are still unreplaced variables
	re := regexp.MustCompile(`\{\{[^}]+\}\}`)
	if re.MatchString(cmdStr) {
		c.JSON(http.StatusBadRequest, CommandExecuteResponse{
			Error: "Not all variables were provided",
		})
		return
	}

	// Execute command
	cmd := exec.Command("sh", "-c", cmdStr)
	output, err := cmd.CombinedOutput()

	response := CommandExecuteResponse{
		Output: string(output),
	}

	if err != nil {
		response.Error = err.Error()
	}

	c.JSON(http.StatusOK, response)
}

// Extract template variables from command string
func extractVariables(cmdStr string) []string {
	re := regexp.MustCompile(`\{\{([^}]+)\}\}`)
	matches := re.FindAllStringSubmatch(cmdStr, -1)

	var variables []string
	seen := make(map[string]bool)
	for _, match := range matches {
		if len(match) > 1 {
			varName := strings.TrimSpace(match[1])
			if !seen[varName] {
				variables = append(variables, varName)
				seen[varName] = true
			}
		}
	}
	return variables
}
