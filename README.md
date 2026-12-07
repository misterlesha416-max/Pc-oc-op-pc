# Трекер цен Onliner

Вставляете ссылку на товар с catalog.onliner.by → приложение добавляет его в items.json,
запускает GitHub Actions, цена находится и появляется в списке. Дальше цены обновляются сами каждые 3 часа.

## Токен (один раз, чтобы добавлять ссылки из приложения)
GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token:
- Repository access: Only select repositories → ваш репозиторий
- Permissions → Repository: Contents = Read and write, Actions = Read and write
Скопируйте токен (github_pat_…) и вставьте в приложении (⚙︎). Хранится только в браузере устройства.
