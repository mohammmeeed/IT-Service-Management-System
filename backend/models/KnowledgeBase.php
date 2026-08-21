<?php
// backend/models/KnowledgeBase.php

require_once __DIR__ . '/../config/database.php';

class KnowledgeBase {
    private PDO $db;

    public function __construct() {
        $database = new Database();
        $this->db = $database->getConnection();
    }

    public function getAllArticles(?int $categoryId = null, ?string $search = null): array {
        $sql = "
            SELECT a.*, c.name as category_name, u.username as author_username, e.first_name as author_first_name, e.last_name as author_last_name
            FROM kb_articles a
            JOIN kb_categories c ON a.category_id = c.id
            JOIN users u ON a.author_id = u.id
            LEFT JOIN employees e ON e.user_id = u.id
            WHERE a.is_published = 1
        ";

        $params = [];

        if ($categoryId) {
            $sql .= " AND a.category_id = :cat_id";
            $params['cat_id'] = $categoryId;
        }

        if (!empty($search)) {
            $sql .= " AND (a.title LIKE :search OR a.content LIKE :search)";
            $params['search'] = '%' . $search . '%';
        }

        $sql .= " ORDER BY a.views_count DESC, a.created_at DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function getArticleById(int $id): ?array {
        $stmtIncrement = $this->db->prepare("UPDATE kb_articles SET views_count = views_count + 1 WHERE id = :id");
        $stmtIncrement->execute(['id' => $id]);

        $stmt = $this->db->prepare("
            SELECT a.*, c.name as category_name, u.username as author_username, e.first_name as author_first_name, e.last_name as author_last_name
            FROM kb_articles a
            JOIN kb_categories c ON a.category_id = c.id
            JOIN users u ON a.author_id = u.id
            LEFT JOIN employees e ON e.user_id = u.id
            WHERE a.id = :id
            LIMIT 1
        ");
        $stmt->execute(['id' => $id]);
        $article = $stmt->fetch();
        return $article ?: null;
    }

    public function getCategories(): array {
        return $this->db->query("
            SELECT c.*, COUNT(a.id) as articles_count
            FROM kb_categories c
            LEFT JOIN kb_articles a ON a.category_id = c.id AND a.is_published = 1
            GROUP BY c.id
            ORDER BY c.name ASC
        ")->fetchAll();
    }

    public function createArticle(array $data): int {
        $stmt = $this->db->prepare("
            INSERT INTO kb_articles (category_id, author_id, title, content, is_published)
            VALUES (:category_id, :author_id, :title, :content, :is_published)
        ");
        $stmt->execute([
            'category_id' => $data['category_id'],
            'author_id' => $data['author_id'],
            'title' => $data['title'],
            'content' => $data['content'],
            'is_published' => $data['is_published'] ?? 1
        ]);
        return (int)$this->db->lastInsertId();
    }
}
