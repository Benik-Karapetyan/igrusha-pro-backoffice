import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AppHeader, TableContainer } from "@containers";
import { api } from "@services";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { DataTable, Icon, TableFooter, TextField } from "@ui-kit";
import { searchIcon } from "@utils";
import debounce from "lodash/debounce";

import { useUserHeaders } from "./hooks/useUserHeaders";

export const UsersPage = () => {
  const navigate = useNavigate();
  const { page, pageSize, searchTerm } = useSearch({ from: "/auth/users" });
  const { headers } = useUserHeaders();
  const params = useMemo(
    () => ({
      page,
      pageSize,
      searchTerm,
    }),
    [page, pageSize, searchTerm]
  );
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchValue, setSearchValue] = useState("");

  const debouncedSearchTermChange = useRef(
    debounce((searchTerm: string) => {
      navigate({
        to: "/users",
        search: { page, pageSize, searchTerm },
      });
    }, 500)
  ).current;

  const handleSearchChange = ({ target: { value } }: ChangeEvent<HTMLInputElement>) => {
    setSearchValue(value);
    debouncedSearchTermChange(value);
  };

  const handlePageChange = (page: number) => {
    void navigate({
      to: "/users",
      search: { page, pageSize },
    });
  };

  const handlePerPageChange = (pageSize: string | number) => {
    void navigate({
      to: "/users",
      search: { page: 1, pageSize: +pageSize },
    });
  };

  const getUsers = useCallback(async () => {
    try {
      setLoading(true);

      const { data } = await api.get("/users", { params });

      setItems(data.items);
      setTotalPages(data.totalPages);
      setTotalRecords(data.totalRecords);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    void getUsers();
  }, [getUsers]);

  return (
    <div>
      <AppHeader title="Users" />

      <div className="flex items-center justify-between p-4 pb-0">
        <TextField
          value={searchValue}
          placeholder="Search by UID, Full Name, Email"
          className="w-[222px]"
          hideDetails
          prependInner={<Icon name={searchIcon} className="mr-2" />}
          onChange={handleSearchChange}
        />
      </div>

      <TableContainer itemsLength={items.length}>
        <div className="overflow-auto">
          <DataTable headers={headers} items={items} loading={loading} hideFooter />
        </div>

        <table className="w-full">
          <TableFooter
            headersLength={headers.length}
            page={params.page}
            onPageChange={handlePageChange}
            itemsPerPage={params.pageSize}
            onItemsPerPageChange={handlePerPageChange}
            pageCount={totalPages}
            itemsTotalCount={totalRecords}
          />
        </table>
      </TableContainer>
    </div>
  );
};
