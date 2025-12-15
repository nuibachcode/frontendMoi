import React, { useState, useEffect } from "react";
import {
  Container,
  Card,
  Table,
  Badge,
  Button,
  Form,
  Spinner,
  Tabs,
  Tab,
  Pagination, // <--- 1. Import Pagination
} from "react-bootstrap";
import axios from "axios";

const ROLES = {
  1: "Admin",
  2: "Doctor",
  3: "Patient",
};

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [key, setKey] = useState("all");

  // --- 2. State cho phân trang ---
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5); // Số lượng user hiển thị trên 1 trang (bạn có thể sửa thành 10)

  useEffect(() => {
    fetchUsers();
  }, []);

  // Reset về trang 1 mỗi khi chuyển Tab để tránh lỗi đang ở trang 2 mà tab mới chỉ có 1 trang
  useEffect(() => {
    setCurrentPage(1);
  }, [key]);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      // Lưu ý: Đây là API giả định, bạn giữ nguyên API của bạn
      const res = await axios.get("http://localhost:8080/api/users", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.EC === 0) {
        setUsers(res.data.DT);
      }
    } catch (error) {
      console.log("Lỗi lấy users:", error);
    }
    setIsLoading(false);
  };

  const handleUpdateRole = async (userId, newRoleId) => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.put(
        `http://localhost:8080/api/users/${userId}/role`,
        { roleId: newRoleId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.EC === 0) {
        alert("Cập nhật quyền thành công!");
        setEditingUser(null);
        fetchUsers();
      } else {
        alert(res.data.EM);
      }
    } catch (error) {
      alert("Lỗi khi cập nhật quyền");
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Bạn có chắc chắn muốn XÓA vĩnh viễn user này?"))
      return;

    try {
      const token = localStorage.getItem("token");
      const res = await axios.delete(
        `http://localhost:8080/api/users/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.EC === 0) {
        alert("Đã xóa thành công!");
        fetchUsers();
      } else {
        alert(res.data.EM);
      }
    } catch (error) {
      alert("Lỗi khi xóa user");
    }
  };

  // --- 3. Component Bảng User (Giữ nguyên logic hiển thị) ---
  const UserTable = ({ data }) => (
    <Table hover responsive className="align-middle mb-0">
      <thead className="bg-light">
        <tr>
          <th>ID</th>
          <th>Họ Tên</th>
          <th>Email</th>
          <th>Số điện thoại</th>
          <th>Vai trò</th>
          <th>Thao tác</th>
        </tr>
      </thead>
      <tbody>
        {data.length > 0 ? (
          data.map((user) => (
            <tr key={user.id}>
              <td>#{user.id}</td>
              <td className="fw-bold text-primary">{user.fullName}</td>
              <td>{user.email}</td>
              <td>{user.phone || "--"}</td>
              <td>
                {editingUser === user.id ? (
                  <Form.Select
                    defaultValue={user.roleId}
                    onChange={(e) => handleUpdateRole(user.id, e.target.value)}
                    size="sm"
                    autoFocus
                  >
                    <option value="1">Admin</option>
                    <option value="2">Doctor</option>
                    <option value="3">Patient</option>
                  </Form.Select>
                ) : (
                  <Badge
                    bg={
                      user.roleId === 1
                        ? "danger"
                        : user.roleId === 2
                        ? "primary"
                        : "success"
                    }
                    className="px-3 py-2"
                  >
                    {ROLES[user.roleId] || "Unknown"}
                  </Badge>
                )}
              </td>
              <td>
                <Button
                  variant="light"
                  size="sm"
                  className="me-2 text-warning border-warning"
                  onClick={() => setEditingUser(user.id)}
                  disabled={editingUser === user.id}
                  title="Sửa quyền"
                >
                  <i className="bi bi-pencil-square"></i>
                </Button>
                <Button
                  variant="light"
                  size="sm"
                  className="text-danger border-danger"
                  onClick={() => handleDeleteUser(user.id)}
                  title="Xóa user"
                >
                  <i className="bi bi-trash"></i>
                </Button>
              </td>
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan="6" className="text-center py-4 text-muted">
              Không có dữ liệu
            </td>
          </tr>
        )}
      </tbody>
    </Table>
  );

  // --- 4. Hàm xử lý logic Phân trang & Render nội dung ---
  const renderPaginatedContent = (filterRole = null) => {
    // Bước 1: Lọc dữ liệu theo Role (nếu có)
    let filteredData = users;
    if (filterRole) {
      filteredData = users.filter((u) => u.roleId === filterRole);
    }

    // Bước 2: Tính toán chỉ số đầu/cuối
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;

    // Bước 3: Cắt mảng dữ liệu để lấy ra các item cho trang hiện tại
    const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);

    // Bước 4: Tính tổng số trang
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    // Bước 5: Tạo danh sách các nút bấm trang (Pagination Items)
    let items = [];
    for (let number = 1; number <= totalPages; number++) {
      items.push(
        <Pagination.Item
          key={number}
          active={number === currentPage}
          onClick={() => setCurrentPage(number)}
        >
          {number}
        </Pagination.Item>
      );
    }

    return (
      <>
        {/* Render bảng với dữ liệu đã cắt (currentItems) */}
        <UserTable data={currentItems} />

        {/* Render thanh phân trang nếu dữ liệu nhiều hơn 1 trang */}
        {totalPages > 1 && (
          <div className="d-flex justify-content-center mt-3">
            <Pagination>
              <Pagination.First
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
              />
              <Pagination.Prev
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
              />
              {items}
              <Pagination.Next
                onClick={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
                disabled={currentPage === totalPages}
              />
              <Pagination.Last
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
              />
            </Pagination>
          </div>
        )}

        {/* Hiển thị thông tin footer nhỏ */}
        <div
          className="text-center text-muted mt-2"
          style={{ fontSize: "0.85rem" }}
        >
          Hiển thị {currentItems.length} trên tổng số {filteredData.length} kết
          quả
        </div>
      </>
    );
  };

  return (
    <Container fluid className="py-4">
      <h3 className="text-primary fw-bold mb-4">
        <i className="bi bi-people-fill me-2"></i>Quản lý Tài khoản & Phân quyền
      </h3>

      <Card className="shadow-sm border-0">
        <Card.Body>
          {isLoading ? (
            <div className="text-center p-5">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : (
            <Tabs
              id="user-tabs"
              activeKey={key}
              onSelect={(k) => setKey(k)}
              className="mb-3"
            >
              <Tab eventKey="all" title={`Tất cả (${users.length})`}>
                {renderPaginatedContent(null)}
              </Tab>

              <Tab
                eventKey="admin"
                title={`Quản trị viên (${
                  users.filter((u) => u.roleId === 1).length
                })`}
              >
                {renderPaginatedContent(1)}
              </Tab>

              <Tab
                eventKey="doctor"
                title={`Bác sĩ (${users.filter((u) => u.roleId === 2).length})`}
              >
                {renderPaginatedContent(2)}
              </Tab>

              <Tab
                eventKey="patient"
                title={`Bệnh nhân (${
                  users.filter((u) => u.roleId === 3).length
                })`}
              >
                {renderPaginatedContent(3)}
              </Tab>
            </Tabs>
          )}
        </Card.Body>
      </Card>
    </Container>
  );
};

export default UserManagement;
