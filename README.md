# Command Runner

A web-based command execution tool built with Go (Gin) and vanilla JavaScript. Execute templated commands with a beautiful UI and see real-time output.

## Features

- 🔍 **Search & Filter**: Quickly find commands by name, group, or content
- 📁 **Command Groups**: Commands organized by categories (ECS, S3, Docker, Kubernetes, etc.)
- 🔧 **Template Variables**: Dynamic command execution with user-provided variables
- 📊 **Real-time Output**: View command output and errors in the UI
- 🎨 **Modern UI**: Clean, responsive design with gradient themes

## Project Structure

```
cd_pro/
├── main.go              # Go backend with Gin framework
├── commands.json        # Command definitions with templates
├── go.mod              # Go module dependencies
├── templates/
│   └── index.html      # Main HTML template
└── static/
    ├── style.css       # Styles
    └── app.js          # Frontend JavaScript
```

## Installation

1. **Initialize Go modules**:
```bash
go mod download
```

2. **Run the application**:
```bash
go run main.go
```

3. **Open your browser**:
Navigate to `http://localhost:8080`

## Usage

### Adding Commands

Edit `commands.json` to add your own commands:

```json
{
  "name": "Your Command Name",
  "cmd": "your command --flag {{variable_name}}",
  "group": "Category"
}
```

### Template Variables

Use `{{variable_name}}` syntax in commands. The UI will automatically:
- Detect template variables
- Generate input fields
- Replace variables before execution

Example:
```json
{
  "name": "List S3 Objects",
  "cmd": "aws s3 ls s3://{{bucket_name}} --profile {{profile}}",
  "group": "S3"
}
```

### Running Commands

1. Browse or search for a command
2. Click to select it
3. Fill in any required variables
4. Click "Run Command"
5. View output in the panel below

## API Endpoints

- `GET /api/commands` - List all commands (supports `?search=` and `?group=` parameters)
- `POST /api/execute` - Execute a command with variables

## Security Note

⚠️ **Warning**: This application executes shell commands. Use only in trusted environments and consider:
- Input validation
- Command whitelisting
- User authentication
- Rate limiting
- Audit logging

## Customization

### Modify Port
Edit `main.go`:
```go
r.Run(":8080") // Change to your preferred port
```

### Add Command Groups
Simply add commands with new group names in `commands.json`

### Styling
Edit `static/style.css` to customize the appearance

## Example Commands Included

- **ECS**: AWS ECS service management
- **S3**: S3 bucket operations
- **EC2**: EC2 instance queries
- **Kubernetes**: Pod and namespace operations
- **Docker**: Container management

## Requirements

- Go 1.21 or higher
- Terminal/shell access for command execution

## License

MIT

## Contributing

Feel free to submit issues and enhancement requests!
